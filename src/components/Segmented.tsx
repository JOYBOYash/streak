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
  const { colors } = useTheme();

  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={styles.row}>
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
              {
                borderColor: selected ? colors.accent : colors.border,
                backgroundColor: selected ? colors.accentSoft : colors.panel,
              },
            ]}
            pressedStyle={{ backgroundColor: colors.tile }}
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
