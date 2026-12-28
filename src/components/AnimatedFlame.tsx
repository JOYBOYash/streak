import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { EASE_IN_OUT, useReducedMotion } from '@/lib/motion';

export const FLAME_ORANGE = '#FF6B1A';
export const FLAME_CORE = '#FFB838';

const FLAME_LOTTIE = require('../../assets/lottie/flame.json');

// Lazy-require lottie-react-native on native only so web bundles stay lean & crash-free.
let NativeLottieView: typeof import('lottie-react-native').default | null = null;
if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    NativeLottieView = require('lottie-react-native').default;
  } catch {
    NativeLottieView = null;
  }
}

/**
 * Animated warm-orange streak flame.
 * Uses Lottie on iOS/Android (`assets/lottie/flame.json`) and a smooth
 * GPU-composited flickering SVG fallback on Web (or when Lottie is unavailable).
 */
export function AnimatedFlame({
  size = 22,
  active = true,
}: {
  size?: number;
  /** When false, renders a calm dimmed flame (e.g. 0-day streak or reduced motion). */
  active?: boolean;
}) {
  const reduced = useReducedMotion();
  const [flicker] = useState(() => new Animated.Value(0));

  const useLottie =
    Platform.OS !== 'web' && NativeLottieView !== null && active && !reduced;

  useEffect(() => {
    if (useLottie || !active || reduced) {
      flicker.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(flicker, {
          toValue: 1,
          duration: 620,
          easing: EASE_IN_OUT,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(flicker, {
          toValue: -1,
          duration: 740,
          easing: EASE_IN_OUT,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(flicker, {
          toValue: 0,
          duration: 580,
          easing: EASE_IN_OUT,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, flicker, reduced, useLottie]);

  const scaleY = flicker.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [0.94, 1, 1.07],
  });
  const scaleX = flicker.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [1.04, 1, 0.96],
  });
  const rotate = flicker.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['2.6deg', '0deg', '-2.8deg'],
  });

  if (useLottie && NativeLottieView) {
    const Lottie = NativeLottieView;
    return (
      <View pointerEvents="none" style={[styles.wrap, { width: size, height: size }]}>
        <Lottie
          source={FLAME_LOTTIE}
          autoPlay
          loop
          speed={1.05}
          style={{ width: size * 1.18, height: size * 1.18 }}
        />
      </View>
    );
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          opacity: active ? 1 : 0.72,
          transform: [{ scaleX }, { scaleY }, { rotate }],
        },
      ]}
    >
      <Svg width={size} height={size} viewBox="3 1.5 18 18.2">
        <Path
          d="M12 2.2c1.2 3.3 5.8 5.4 5.8 10.6a5.8 5.8 0 1 1-11.6 0c0-2.6 1.4-4.3 2.5-5.2-.1 1.7.6 2.8 1.4 2.8-.2-3.1.5-5.9 1.9-8.2Z"
          fill={FLAME_ORANGE}
        />
        <Path
          d="M12 10.4c.7 1.5 2.5 2.4 2.5 4.6a2.5 2.5 0 0 1-5 0c0-1.5 1-2.5 1.8-3.2.1.6.3 1 .7 1Z"
          fill={FLAME_CORE}
        />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
