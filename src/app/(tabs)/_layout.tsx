import { Tabs } from 'expo-router';
import { Platform, StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { useTheme } from '@/theme';
import { fonts, motion } from '@/theme/tokens';

export default function TabsLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        animation: 'fade',
        transitionSpec: {
          animation: 'timing',
          config: { duration: motion.tab },
        },
        sceneStyle: { backgroundColor: colors.bg },
        tabBarActiveTintColor: colors.strong,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: {
          fontFamily: fonts.medium,
          fontSize: 10.5,
          lineHeight: 13,
        },
        tabBarIconStyle: {
          marginTop: 2,
        },
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: Platform.select({ ios: 86, default: 68 }),
          paddingTop: 6,
          paddingBottom: Platform.select({ ios: 28, default: 6 }),
          elevation: 0,
          shadowOpacity: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Today',
          tabBarLabel: 'Today',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="today" focused={focused} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="streak"
        options={{
          title: 'Streak',
          tabBarLabel: 'Streak',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="flame" focused={focused} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="settings" focused={focused} color={color as string} />
          ),
        }}
      />
    </Tabs>
  );
}

function TabIcon({
  name,
  focused,
  color,
}: {
  name: IconName;
  focused: boolean;
  color: string;
}) {
  return <Icon name={name} size={21} color={color} strokeWidth={focused ? 2.1 : 1.8} />;
}
