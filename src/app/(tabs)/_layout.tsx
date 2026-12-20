import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';
import { fonts, motion, radii } from '@/theme/tokens';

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
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: {
          fontFamily: fonts.medium,
          fontSize: 11,
          lineHeight: 14,
        },
        tabBarItemStyle: {
          paddingTop: 6,
          paddingBottom: 6,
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
          ...squircle(30),
          backgroundColor: colors.node,
          borderColor: colors.border,
          borderTopColor: colors.border,
          borderWidth: StyleSheet.hairlineWidth,
          borderTopWidth: StyleSheet.hairlineWidth,
          paddingTop: 6,
          paddingBottom: 6,
          ...depthStyle(scheme, 'float'),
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
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.iconPill,
        focused && { backgroundColor: colors.accentSoft },
      ]}
    >
      <Icon name={name} size={focused ? 19 : 18} color={focused ? colors.accent : color} />
    </View>
  );
}

const styles = StyleSheet.create({
  iconPill: {
    width: 42,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    ...squircle(radii.pill),
  },
});
