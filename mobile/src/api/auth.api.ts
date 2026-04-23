import apiClient from "./client";
import { User } from "@/src/store/auth.store";

interface AuthResponse {
  user: User;
  access_token: string;
  refresh_token: string;
}

interface RegisterPayload {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  city: string;
  country: string;
  display_name?: string;
  currency?: string;
}

interface LoginPayload {
  email: string;
  password: string;
}

export const authApi = {
  register: (payload: RegisterPayload) =>
    apiClient.post<AuthResponse>("/auth/register", payload),

  login: (payload: LoginPayload) =>
    apiClient.post<AuthResponse>("/auth/login", payload),

  me: () => apiClient.get<User>("/auth/me"),
};