import { Redirect } from "expo-router";
import { useAuthStore } from "@/src/store/auth.store";

export default function Index() {
  const { accessToken } = useAuthStore();

  if (accessToken) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/login" />;
}