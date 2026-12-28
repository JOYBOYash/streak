import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { EASE_SMOOTH, MOTION_DURATION, useReducedMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import type { AppColors } from '@/theme/tokens';

export function ProgressLine({
  progress,
  height = 5,
  tone = 'accent',
  trackTone = 'tile',
  inverted = false,
}: {
  progress: number;
  height?: number;
  tone?: 'accent' | 'strong' | 'success' | 'danger';
  trackTone?: Extract<keyof AppColors, 'tile' | 'panel' | 'border'>;
  inverted?: boolean;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const clamped = Math.min(1, Math.max(0, progress));
  const [width, setWidth] = useState(0);
  const [anim] = useState(() => new Animated.Value(clamped));

  useEffect(() => {
    if (reduced) {
      anim.setValue(clamped);
      return;
    }
    Animated.timing(anim, {
      toValue: clamped,
      duration: MOTION_DURATION.progress,
      easing: EASE_SMOOTH,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [anim, clamped, reduced]);

  const translateX =
    width > 0
      ? anim.interpolate({
          inputRange: [0, 1],
          outputRange: [-width / 2, 0],
        })
      : 0;

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[
        styles.track,
        {
          height,
          backgroundColor: inverted ? 'rgba(128, 128, 128, 0.28)' : colors[trackTone],
          borderRadius: height,
        },
      ]}
    >
      <Animated.View
        style={{
          width: '100%',
          height,
          borderRadius: height,
          backgroundColor: inverted ? colors.onInk : colors[tone],
          transform: width > 0 ? [{ translateX }, { scaleX: anim }] : [{ scaleX: clamped }],
        }}
      />
    </View>
  );
}

export function SegmentedProgress({
  total,
  done,
  current = null,
  height = 5,
  inverted = false,
}: {
  total: number;
  done: number;
  current?: number | null;
  height?: number;
  inverted?: boolean;
}) {
  const { colors } = useTheme();
  if (total <= 0) return null;
  const clampedDone = Math.min(total, Math.max(0, done));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: clampedDone }}
      style={styles.segments}
    >
      {Array.from({ length: total }, (_, index) => {
        const complete = index < clampedDone;
        const isCurrent = !complete && current === index;
        const color = inverted
          ? complete
            ? colors.onInk
            : isCurrent
              ? 'rgba(128, 128, 128, 0.72)'
              : 'rgba(128, 128, 128, 0.28)'
          : complete
            ? colors.strong
            : isCurrent
              ? colors.muted
              : colors.tile;
        return (
          <View
            key={index}
            style={{
              flex: 1,
              height,
              borderRadius: height,
              backgroundColor: color,
            }}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  segments: {
    width: '100%',
    flexDirection: 'row',
    gap: 5,
  },
});
