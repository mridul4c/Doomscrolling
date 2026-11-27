import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';

import { haptics } from '@/core/haptics';
import { useTheme } from '@/core/theme';
import { appCopy } from '@/product/config/appCopy';
import { TabIcon, type TabIconName } from '@/product/features/tabs/TabIcon';

const icon = (name: TabIconName) =>
  function Icon({ color }: { color: ColorValue }) {
    return <TabIcon name={name} color={color} />;
  };

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenListeners={{ tabPress: () => haptics.select() }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 12 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: appCopy.tabs.today,
          tabBarIcon: icon('today'),
          tabBarButtonTestID: 'tab-today',
        }}
      />
      <Tabs.Screen
        name="plan"
        options={{
          title: appCopy.tabs.plan,
          tabBarIcon: icon('plan'),
          tabBarButtonTestID: 'tab-plan',
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: appCopy.tabs.progress,
          tabBarIcon: icon('progress'),
          tabBarButtonTestID: 'tab-progress',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: appCopy.tabs.settings,
          tabBarIcon: icon('settings'),
          tabBarButtonTestID: 'tab-settings',
        }}
      />
    </Tabs>
  );
}
