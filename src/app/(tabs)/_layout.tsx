import { Tabs } from 'expo-router';
import { Pressable, Text, type ColorValue } from 'react-native';

import { colors } from '../../components/ui';
import { useAuth } from '../../lib/auth';

function TabGlyph({ glyph, color }: { glyph: string; color: ColorValue }) {
  return <Text style={{ fontSize: 20, color }}>{glyph}</Text>;
}

export default function TabLayout() {
  const { token, user, signOut } = useAuth();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        headerRight: () => (
          <Pressable accessibilityRole="button" onPress={signOut} style={{ paddingHorizontal: 16 }}>
            <Text style={{ color: colors.primary, fontSize: 15 }}>Sign out ({user?.fullName ?? token})</Text>
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Trip', tabBarIcon: ({ color }) => <TabGlyph glyph="▶" color={color} /> }}
      />
      <Tabs.Screen
        name="vehicles"
        options={{ title: 'My vehicles', tabBarIcon: ({ color }) => <TabGlyph glyph="🚗" color={color} /> }}
      />
      <Tabs.Screen
        name="history"
        options={{ title: 'History', tabBarIcon: ({ color }) => <TabGlyph glyph="☰" color={color} /> }}
      />
    </Tabs>
  );
}
