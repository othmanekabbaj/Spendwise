import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { colors } from "@/src/theme";

const isIOS = Platform.OS === "ios";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 0.5,
          height: isIOS ? 80 : 60,
          paddingBottom: isIOS ? 24 : 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Home", tabBarIcon: ({ color }) => <TabIcon icon="⊞" color={color} /> }}
      />
      <Tabs.Screen
        name="transactions"
        options={{ title: "Txns", tabBarIcon: ({ color }) => <TabIcon icon="⟺" color={color} /> }}
      />
      <Tabs.Screen
        name="advisor"
        options={{ title: "Advisor", tabBarIcon: ({ color }) => <TabIcon icon="◉" color={color} /> }}
      />
      <Tabs.Screen
        name="insights"
        options={{ title: "Insights", tabBarIcon: ({ color }) => <TabIcon icon="◈" color={color} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "You", tabBarIcon: ({ color }) => <TabIcon icon="◎" color={color} /> }}
      />
      <Tabs.Screen
        name="budgets"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="goals"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="categories"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="add-transaction"
        options={{ href: null }}
      />
    </Tabs>
  );
}

import { Text, View } from "react-native";
function TabIcon({ icon, color }: { icon: string; color: string }) {
  return <Text style={{ fontSize: 20, color }}>{icon}</Text>;
}