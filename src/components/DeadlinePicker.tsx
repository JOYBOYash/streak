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
      <AppText variant="label" tone="faint">
        Day
      </AppText>
      <View style={styles.row}>
        <Chip label="No deadline" selected={value === null} onPress={() => chooseDay(null)} />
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
          <AppText variant="label" tone="faint" style={styles.timeLabel}>
            Time
          </AppText>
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
            tone={isOverdue(value) ? 'dim' : 'muted'}
            style={styles.summary}
          >
            {formatDeadlineQuiet(value)}
          </AppText>
        </>
      ) : (
        <AppText variant="base" tone="faint" style={styles.summary}>
          No deadline. It stays quiet.
        </AppText>
      )}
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
          borderColor: selected ? colors.accent : colors.border,
          backgroundColor: selected ? colors.accentSoft : colors.panel,
        },
      ]}
      pressedStyle={{ backgroundColor: colors.tile }}
    >
      <AppText variant={selected ? 'baseStrong' : 'base'} tone={selected ? 'strong' : 'muted'}>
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
  },
  chip: {
    minHeight: 40,
    borderRadius: radii.input,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeLabel: {
    marginTop: 18,
  },
  summary: {
    marginTop: 12,
  },
});
