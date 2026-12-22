import { StyleSheet, View } from 'react-native';

import {
  DEADLINE_PRESETS,
  deadlineForPreset,
  deadlinePresetFor,
  formatDeadlineQuiet,
  isOverdue,
  type DeadlinePreset,
} from '@/lib/deadline';
import { formatTimeOfDay } from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import { DEADLINE_HOURS } from '@/lib/practice';
import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export function DeadlinePicker({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const haptics = useHaptics();
  const preset = value ? deadlinePresetFor(value) : null;
  const hour = value ? new Date(value).getHours() : 18;

  function chooseDay(next: DeadlinePreset | null) {
    haptics.select();
    if (next === null) {
      onChange(null);
      return;
    }
    onChange(deadlineForPreset(next, hour));
  }

  function chooseHour(next: number) {
    haptics.select();
    onChange(deadlineForPreset(preset ?? 'today', next));
  }

  return (
    <View>
      <AppText variant="eyebrow" tone="faint">
        DUE
      </AppText>
      <View style={styles.row}>
        <Chip label="None" selected={value === null} onPress={() => chooseDay(null)} />
        {DEADLINE_PRESETS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={preset === option.value}
            onPress={() => chooseDay(option.value)}
          />
        ))}
      </View>

      {value ? (
        <>
          <View style={styles.row}>
            {DEADLINE_HOURS.map((item) => (
              <Chip
                key={item}
                label={formatTimeOfDay(item, 0)}
                selected={new Date(value).getHours() === item}
                onPress={() => chooseHour(item)}
              />
            ))}
          </View>
          <AppText
            variant="base"
            tone={isOverdue(value) ? 'strong' : 'faint'}
            style={styles.summary}
          >
            {isOverdue(value) ? 'Overdue · ' : ''}
            {formatDeadlineQuiet(value)}
          </AppText>
        </>
      ) : null}
    </View>
  );
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[
        styles.chip,
        {
          borderColor: selected ? colors.ink : colors.border,
          backgroundColor: selected ? colors.ink : colors.panel,
        },
      ]}
      pressedStyle={{ backgroundColor: selected ? colors.inkHover : colors.tile }}
    >
      <AppText variant={selected ? 'baseStrong' : 'base'} tone={selected ? 'onInk' : 'muted'}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
    marginBottom: 8,
  },
  chip: {
    minHeight: 38,
    borderRadius: radii.input,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: {
    marginTop: 2,
  },
});
