import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { squircle, depthStyle } from '@/theme/depth';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Option<T extends string | number> = {
  value: T;
  label: string;
};

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  compact = false,
}: {
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  label?: string;
  compact?: boolean;
}) {
  const { colors, scheme } = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.row, { backgroundColor: colors.tile }]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressableScale
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            style={[
              styles.segment,
              compact && styles.compact,
              selected && {
                backgroundColor: colors.control,
                ...depthStyle(scheme, 'segment'),
              },
            ]}
            pressedStyle={{ opacity: 0.75 }}
            scaleTo={0.98}
          >
            <AppText
              variant={selected ? 'baseStrong' : 'base'}
              tone={selected ? 'strong' : 'muted'}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    ...squircle(9),
    padding: 2,
    gap: 2,
  },
  segment: {
    flex: 1,
    minHeight: 36,
    ...squircle(7),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  compact: {
    minHeight: 32,
  },
});
