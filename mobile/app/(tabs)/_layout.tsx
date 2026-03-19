import { Tabs } from 'expo-router';
import { Text } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 0.5,
          borderTopColor: '#E0E0E0',
          paddingBottom: 8,
          paddingTop: 8,
          height: 60,
        },
        tabBarActiveTintColor: '#1A1A1A',
        tabBarInactiveTintColor: '#999',
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index"
        options={{ title: 'Home', tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>⊞</Text> }} />
      <Tabs.Screen name="transactions"
        options={{ title: 'Txns', tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>⇄</Text> }} />
      <Tabs.Screen name="advisor"
        options={{ title: 'Advisor', tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>◎</Text> }} />
      <Tabs.Screen name="insights"
        options={{ title: 'Insights', tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>◇</Text> }} />
      <Tabs.Screen name="profile"
        options={{ title: 'You', tabBarIcon: ({ color }) => <Text style={{ fontSize: 18, color }}>○</Text> }} />
    </Tabs>
  );
}