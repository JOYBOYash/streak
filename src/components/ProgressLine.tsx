import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import type { AppColors } from '@/theme/tokens';

export function ProgressLine({
  progress,
  height = 3,
  tone = 'accent',
  trackTone = 'tile',
}: {
  progress: number;
  height?: number;
  tone?: 'accent' | 'strong' | 'success' | 'danger';
  trackTone?: Extract<keyof AppColors, 'tile' | 'panel' | 'border'>;
}) {
  const { colors } = useTheme();
  const clamped = Math.min(1, Math.max(0, progress));

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[styles.track, { height, backgroundColor: colors[trackTone], borderRadius: height }]}
    >
      <View
        style={{
          width: `${clamped * 100}%`,
          height,
          borderRadius: height,
          backgroundColor: colors[tone],
        }}
      />
    </View>
  );
}

export function SegmentedProgress({
  total,
  done,
  current = null,
  height = 4,
}: {
  total: number;
  done: number;
  current?: number | null;
  height?: number;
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
        return (
          <View
            key={index}
            style={{
              flex: 1,
              height,
              borderRadius: height,
              backgroundColor: complete
                ? colors.strong
                : isCurrent
                  ? colors.muted
                  : colors.tile,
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
    gap: 4,
  },
});
