import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';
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
                backgroundColor: colors.node,
                shadowColor: scheme === 'dark' ? '#000000' : '#4a463c',
                shadowOpacity: scheme === 'dark' ? 0.24 : 0.1,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 3 },
                elevation: 2,
              },
            ]}
            pressedStyle={{ opacity: 0.75 }}
            scaleTo={0.97}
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
    borderRadius: radii.pill,
    padding: 4,
    gap: 2,
  },
  segment: {
    flex: 1,
    minHeight: 42,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  compact: {
    minHeight: 38,
  },
});
