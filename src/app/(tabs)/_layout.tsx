import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddSheet } from '@/components/AddSheet';
import { AnimatedFlame } from '@/components/AnimatedFlame';
import { AppText } from '@/components/AppText';
import { Icon, type IconName } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { useHaptics } from '@/lib/haptics';
import { EASE_SMOOTH, MOTION_DURATION, useReducedMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';
import { useResponsive } from '@/theme/layout';
import { radii } from '@/theme/tokens';

type TabRouteName = 'index' | 'streak' | 'settings';

const TAB_META: Record<TabRouteName, { label: string; icon: IconName }> = {
  index: { label: 'Today', icon: 'today' },
  streak: { label: 'Streak', icon: 'flame' },
  settings: { label: 'Settings', icon: 'settings' },
};

const PILL_PADDING = 5;

export default function TabsLayout() {
  const { colors } = useTheme();
  const [addOpen, setAddOpen] = useState(false);

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
          animation: 'shift',
          transitionSpec: {
            animation: 'timing',
            config: { duration: MOTION_DURATION.tab, easing: EASE_SMOOTH },
          },
          sceneStyle: { backgroundColor: colors.bg },
        }}
        tabBar={(props) => (
          <FloatingTabBar
            routes={props.state.routes}
            activeIndex={props.state.index}
            onPressRoute={(route) => {
              const event = props.emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!event.defaultPrevented) {
                props.navigateToTab(route.key);
              }
            }}
            onAdd={() => setAddOpen(true)}
          />
        )}
      >
        <Tabs.Screen name="index" options={{ title: 'Today' }} />
        <Tabs.Screen name="streak" options={{ title: 'Streak' }} />
        <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
      </Tabs>

      <AddSheet visible={addOpen} onClose={() => setAddOpen(false)} />
    </>
  );
}

function FloatingTabBar({
  routes,
  activeIndex,
  onPressRoute,
  onAdd,
}: {
  routes: { key: string; name: string; params?: object }[];
  activeIndex: number;
  onPressRoute: (route: { key: string; name: string; params?: object }) => void;
  onAdd: () => void;
}) {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const haptics = useHaptics();
  const reduced = useReducedMotion();
  const { isCompact } = useResponsive();
  const bottom = Math.max(insets.bottom, 12) + 4;

  const [dockWidth, setDockWidth] = useState(0);
  const [slideX] = useState(() => new Animated.Value(0));
  const [addRotate] = useState(() => new Animated.Value(0));
  const [addRippleScale] = useState(() => new Animated.Value(1));
  const [addRippleOpacity] = useState(() => new Animated.Value(0));

  const visibleCount = Math.max(1, routes.length);
  const tabWidth = dockWidth > 0 ? (dockWidth - PILL_PADDING * 2) / visibleCount : 0;

  useEffect(() => {
    if (tabWidth <= 0) return;
    const target = activeIndex * tabWidth;
    if (reduced) {
      slideX.setValue(target);
      return;
    }
    Animated.timing(slideX, {
      toValue: target,
      duration: MOTION_DURATION.tab,
      easing: EASE_SMOOTH,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [activeIndex, reduced, slideX, tabWidth]);

  function pressAdd() {
    haptics.soft();
    if (!reduced) {
      addRotate.setValue(0);
      addRippleScale.setValue(0.95);
      addRippleOpacity.setValue(0.45);
      Animated.parallel([
        Animated.timing(addRotate, {
          toValue: 1,
          duration: 280,
          easing: EASE_SMOOTH,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(addRippleScale, {
          toValue: 1.55,
          duration: 420,
          easing: EASE_SMOOTH,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(addRippleOpacity, {
          toValue: 0,
          duration: 420,
          easing: EASE_SMOOTH,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]).start();
    }
    onAdd();
  }

  const spin = addRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '90deg'],
  });

  const dockGlassBg =
    scheme === 'dark' ? 'rgba(18, 18, 18, 0.72)' : 'rgba(255, 255, 255, 0.74)';
  const dockGlassBorder =
    scheme === 'dark' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.1)';
  const activePillBg =
    scheme === 'dark' ? 'rgba(255, 255, 255, 0.13)' : 'rgba(0, 0, 0, 0.08)';
  const webGlass = (
    Platform.OS === 'web'
      ? {
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
        }
      : null
  ) as unknown as ViewStyle | null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.barOuter, { bottom, paddingHorizontal: isCompact ? 12 : 18 }]}
    >
      <View style={styles.barRow}>
        <View
          onLayout={(event) => setDockWidth(event.nativeEvent.layout.width)}
          style={[
            styles.pillDock,
            squircle(radii.pill),
            depthStyle(scheme, 'float'),
            webGlass,
            {
              overflow: 'hidden',
              backgroundColor: Platform.OS === 'web' ? dockGlassBg : 'transparent',
              borderColor: dockGlassBorder,
            },
          ]}
        >
          {Platform.OS !== 'web' ? (
            <BlurView
              intensity={scheme === 'dark' ? 42 : 48}
              tint={scheme === 'dark' ? 'dark' : 'light'}
              style={[StyleSheet.absoluteFill, { backgroundColor: dockGlassBg }]}
            />
          ) : null}
          {tabWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.activeIndicator,
                squircle(radii.pill),
                {
                  width: tabWidth,
                  backgroundColor: activePillBg,
                  transform: [{ translateX: slideX }],
                },
              ]}
            />
          ) : null}

          {routes.map((route, index) => {
            const meta = TAB_META[route.name as TabRouteName];
            if (!meta) return null;
            const focused = index === activeIndex;
            return (
              <PressableScale
                key={route.key}
                onPress={() => {
                  if (!focused) haptics.select();
                  onPressRoute(route);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={meta.label}
                style={styles.tabItem}
                scaleTo={0.92}
              >
                {meta.icon === 'flame' && focused ? (
                  <AnimatedFlame size={19} active />
                ) : (
                  <Icon
                    name={meta.icon}
                    size={18}
                    color={focused ? colors.strong : colors.faint}
                    strokeWidth={focused ? 2.2 : 1.8}
                  />
                )}
                {!isCompact || focused ? (
                  <AppText
                    variant={focused ? 'baseStrong' : 'label'}
                    tone={focused ? 'strong' : 'faint'}
                    numberOfLines={1}
                    style={styles.tabLabel}
                  >
                    {meta.label}
                  </AppText>
                ) : null}
              </PressableScale>
            );
          })}
        </View>

        <View style={styles.addWrap}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.addPulseRing,
              {
                borderColor: colors.strong,
                opacity: addRippleOpacity,
                transform: [{ scale: addRippleScale }],
              },
            ]}
          />
          <PressableScale
            onPress={pressAdd}
            accessibilityRole="button"
            accessibilityLabel="Add task or chain"
            style={[
              styles.addOrb,
              depthStyle(scheme, 'float'),
              webGlass,
              {
                backgroundColor:
                  scheme === 'dark' ? 'rgba(240, 240, 240, 0.9)' : 'rgba(26, 26, 26, 0.88)',
                borderColor:
                  scheme === 'dark' ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.25)',
              },
            ]}
            pressedStyle={{ backgroundColor: colors.inkHover }}
            scaleTo={0.9}
          >
            <Animated.View style={{ transform: [{ rotate: spin }] }}>
              <Icon name="plus" size={24} color={colors.onInk} strokeWidth={2.4} />
            </Animated.View>
          </PressableScale>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  barRow: {
    width: '100%',
    maxWidth: 440,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pillDock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: PILL_PADDING,
    height: 60,
    borderWidth: StyleSheet.hairlineWidth,
    position: 'relative',
  },
  activeIndicator: {
    position: 'absolute',
    top: PILL_PADDING,
    bottom: PILL_PADDING,
    left: PILL_PADDING,
  },
  tabItem: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    zIndex: 2,
  },
  tabLabel: {
    fontSize: 12.5,
    lineHeight: 16,
  },
  addWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPulseRing: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
  },
  addOrb: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
