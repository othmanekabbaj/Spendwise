import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "@/src/store/auth.store";
import { Platform } from "react-native";
import Constants from "expo-constants";

const getBaseUrl = () => {
  if (!__DEV__) {
    // In production, use the environment variable if configured.
    return (
      process.env.EXPO_PUBLIC_API_URL ||
      "https://your-production-url.com/api/v1"
    );
  }

  const devPort = process.env.EXPO_PUBLIC_API_PORT || "8001";

  // For development, use the host machine's IP for the emulator/device.
  if (Platform.OS === "android") {
    return `http://10.0.2.2:${devPort}/api/v1`; // Android emulator
  }

  // For iOS simulator or device, use the detected IP.
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const ip = hostUri.split(":")[0];
    return `http://${ip}:${devPort}/api/v1`;
  }

  // Local fallback.
  return `http://127.0.0.1:${devPort}/api/v1`;
};

const BASE_URL = getBaseUrl();
console.log("[API] Connecting to:", BASE_URL);

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
});

// ── Request interceptor: attach access token ──────────────────────────────
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: 401 → refresh → retry once ─────────────────────
let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

const drainQueue = (newToken: string) => {
  refreshQueue.forEach((resolve) => resolve(newToken));
  refreshQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retried?: boolean;
    };

    const is401 = error.response?.status === 401;
    const alreadyRetried = originalRequest._retried;
    const isRefreshEndpoint = originalRequest.url?.includes("/auth/refresh");

    if (!is401 || alreadyRetried || isRefreshEndpoint) {
      return Promise.reject(error);
    }

    originalRequest._retried = true;

    if (isRefreshing) {
      // Another request is already refreshing — queue this one
      return new Promise((resolve) => {
        refreshQueue.push((token: string) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          resolve(apiClient(originalRequest));
        });
      });
    }

    isRefreshing = true;

    try {
      const { refreshToken, setAccessToken, clearAuth } =
        useAuthStore.getState();

      if (!refreshToken) {
        clearAuth();
        return Promise.reject(error);
      }

      const { data } = await apiClient.post<{ access_token: string }>(
        "/auth/refresh",
        { refresh_token: refreshToken },
      );

      const newAccessToken = data.access_token;
      setAccessToken(newAccessToken);
      drainQueue(newAccessToken);

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      return apiClient(originalRequest);
    } catch {
      // Refresh failed — force logout
      useAuthStore.getState().clearAuth();
      return Promise.reject(error);
    } finally {
      isRefreshing = false;
    }
  },
);

export default apiClient;
