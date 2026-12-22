import { Slider } from '@miblanchard/react-native-slider';
import { View, StyleSheet } from 'react-native';

import { useTheme } from '@/theme';
import { AppText } from './AppText';

export function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  formatValue,
  minLabel,
  maxLabel,
  accessibilityLabel,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
  minLabel?: string;
  maxLabel?: string;
  accessibilityLabel?: string;
}) {
  const { colors, scheme } = useTheme();
  const display = formatValue ? formatValue(value) : String(value);

  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityValue={{ min, max, now: value, text: display }}
      style={styles.wrap}
    >
      <View style={styles.head}>
        <AppText variant="body" tone="muted">
          {label}
        </AppText>
        <AppText variant="bodyStrong" tone="strong" style={styles.value}>
          {display}
        </AppText>
      </View>
      <Slider
        value={value}
        minimumValue={min}
        maximumValue={max}
        step={step}
        onValueChange={(next) => {
          const raw = Array.isArray(next) ? next[0] : next;
          const rounded = Math.round(raw / step) * step;
          if (rounded !== value) onChange(rounded);
        }}
        minimumTrackTintColor={colors.strong}
        maximumTrackTintColor={colors.tile}
        thumbTintColor={colors.node}
        thumbStyle={{
          width: 24,
          height: 24,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.borderHover,
          ...(scheme === 'dark'
            ? { shadowColor: '#000000', shadowOpacity: 0.6, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } }
            : { shadowColor: '#000000', shadowOpacity: 0.18, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } }),
        }}
        trackStyle={{ height: 4, borderRadius: 2 }}
        trackClickable
        animateTransitions
        containerStyle={styles.slider}
      />
      {minLabel || maxLabel ? (
        <View style={styles.ends}>
          <AppText variant="base" tone="faint">
            {minLabel ?? ''}
          </AppText>
          <AppText variant="base" tone="faint">
            {maxLabel ?? ''}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 2,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  value: {
    fontVariant: ['tabular-nums'],
  },
  slider: {
    height: 34,
    marginHorizontal: -4,
  },
  ends: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -8,
  },
});
