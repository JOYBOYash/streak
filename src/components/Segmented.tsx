import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';
import { AppText } from './AppText';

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
  const { colors } = useTheme();

  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={styles.row}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            style={({ pressed }) => [
              styles.segment,
              compact && styles.compact,
              {
                borderColor: selected ? colors.accent : colors.border,
                backgroundColor: selected ? colors.accentSoft : colors.panel,
              },
              pressed && { backgroundColor: colors.tile },
            ]}
          >
            <AppText
              variant={selected ? 'baseStrong' : 'base'}
              tone={selected ? 'white' : 'muted'}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.input,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  compact: {
    minHeight: 40,
  },
});
