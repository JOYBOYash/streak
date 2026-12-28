import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useReducedMotion } from '@/lib/motion';

/**
 * Subtle, glossy rounded red corner vignette displayed when a focus timer
 * nears zero (inspired by low-HP game screen edges). Non-blocking overlay.
 */
export function TimerEdgeGlow({
  intensity,
  active,
}: {
  /** 0 (hidden) to 1 (full subtle urgency) */
  intensity: number;
  active: boolean;
}) {
  const reduced = useReducedMotion();
  const [pulse] = useState(() => new Animated.Value(0.8));
  const [fade] = useState(() => new Animated.Value(active ? 1 : 0));

  useEffect(() => {
    Animated.timing(fade, {
      toValue: active ? 1 : 0,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [active, fade]);

  useEffect(() => {
    if (!active || reduced) {
      pulse.setValue(0.85);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulse, {
          toValue: 0.62,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, pulse, reduced]);

  const clamped = Math.min(1, Math.max(0, intensity));
  if (!active && clamped === 0) return null;

  const opacity = Animated.multiply(fade, Animated.multiply(pulse, clamped));

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id="glowTL" cx="0%" cy="0%" r="48%" fx="0%" fy="0%">
            <Stop offset="0%" stopColor="#ff3b30" stopOpacity="0.48" />
            <Stop offset="45%" stopColor="#ff3b30" stopOpacity="0.16" />
            <Stop offset="100%" stopColor="#ff3b30" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="glowTR" cx="100%" cy="0%" r="48%" fx="100%" fy="0%">
            <Stop offset="0%" stopColor="#ff3b30" stopOpacity="0.48" />
            <Stop offset="45%" stopColor="#ff3b30" stopOpacity="0.16" />
            <Stop offset="100%" stopColor="#ff3b30" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="glowBL" cx="0%" cy="100%" r="48%" fx="0%" fy="100%">
            <Stop offset="0%" stopColor="#ff3b30" stopOpacity="0.46" />
            <Stop offset="45%" stopColor="#ff3b30" stopOpacity="0.14" />
            <Stop offset="100%" stopColor="#ff3b30" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="glowBR" cx="100%" cy="100%" r="48%" fx="100%" fy="100%">
            <Stop offset="0%" stopColor="#ff3b30" stopOpacity="0.46" />
            <Stop offset="45%" stopColor="#ff3b30" stopOpacity="0.14" />
            <Stop offset="100%" stopColor="#ff3b30" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#glowTL)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#glowTR)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#glowBL)" />
        <Rect x="0" y="0" width="100" height="100" fill="url(#glowBR)" />
      </Svg>
      <View
        style={[
          styles.innerRim,
          { borderColor: 'rgba(255, 59, 48, 0.24)' },
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  innerRim: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderRadius: 34,
    borderWidth: 2,
  },
});
