import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { useTheme } from '@/theme';
import { fonts, motion } from '@/theme/tokens';

export default function TabsLayout() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();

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
          fontSize: 11,
          lineHeight: 14,
        },
        tabBarItemStyle: {
          paddingTop: 5,
          paddingBottom: 5,
        },
        tabBarIconStyle: {
          marginBottom: 1,
        },
        tabBarStyle: {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: Math.max(insets.bottom, 10) + 4,
          height: 70,
          borderRadius: 30,
          backgroundColor: colors.node,
          borderTopColor: 'transparent',
          borderTopWidth: 0,
          paddingTop: 6,
          paddingBottom: 6,
          ...(Platform.OS === 'web'
            ? {
                boxShadow:
                  scheme === 'dark'
                    ? '0 10px 20px rgba(0, 0, 0, 0.32)'
                    : '0 10px 20px rgba(74, 70, 60, 0.13)',
              }
            : {
                shadowColor: scheme === 'dark' ? '#000000' : '#4a463c',
                shadowOpacity: scheme === 'dark' ? 0.32 : 0.13,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: 10 },
              }),
          elevation: 10,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Today',
          tabBarLabel: 'Today',
          tabBarIcon: ({ color, focused }) => (
            <Icon name="today" size={focused ? 20 : 19} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="streak"
        options={{
          title: 'Streak',
          tabBarLabel: 'Streak',
          tabBarIcon: ({ color, focused }) => (
            <Icon name="flame" size={focused ? 20 : 19} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, focused }) => (
            <Icon name="settings" size={focused ? 20 : 19} color={color as string} />
          ),
        }}
      />
    </Tabs>
  );
}
