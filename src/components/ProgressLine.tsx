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

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
});
