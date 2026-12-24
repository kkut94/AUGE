import { Tabs } from 'expo-router/js-tabs';
import { BarChart3, House, Settings, SlidersHorizontal, Target, type LucideIcon } from 'lucide-react-native';

import type { ColorValue } from 'react-native';

import { BottomNavigation } from '@/components';
import { useTheme } from '@/theme';

const icon = (Icon: LucideIcon) => {
  function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return <Icon color={color as string} size={size} strokeWidth={focused ? 2.4 : 2} />;
  }
  return TabIcon;
};

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <BottomNavigation {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}>
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon(House) }} />
      <Tabs.Screen name="limits" options={{ title: 'Limits', tabBarIcon: icon(SlidersHorizontal) }} />
      <Tabs.Screen name="focus" options={{ title: 'Focus', tabBarIcon: icon(Target) }} />
      <Tabs.Screen name="insights" options={{ title: 'Insights', tabBarIcon: icon(BarChart3) }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon(Settings) }} />
    </Tabs>
  );
}
