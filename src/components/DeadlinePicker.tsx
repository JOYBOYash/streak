import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import {
  DEADLINE_PRESETS,
  deadlineForPreset,
  deadlinePresetFor,
  formatDeadlineQuiet,
  isOverdue,
  type DeadlinePreset,
} from '@/lib/deadline';
import {
  addDays,
  formatMonthYear,
  formatTimeOfDay,
  startOfDay,
  startOfWeek,
} from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import { DEADLINE_HOURS } from '@/lib/practice';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { fonts, radii } from '@/theme/tokens';
import { AppText } from './AppText';
import { IconButton } from './Button';
import { PressableScale } from './PressableScale';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

function to12Hour(hour24: number): { hour12: number; period: 'AM' | 'PM' } {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const mod = hour24 % 12;
  return { hour12: mod === 0 ? 12 : mod, period };
}

function to24Hour(hour12: number, period: 'AM' | 'PM'): number {
  const clamped = Math.min(12, Math.max(1, hour12));
  if (period === 'AM') return clamped === 12 ? 0 : clamped;
  return clamped === 12 ? 12 : clamped + 12;
}

export function DeadlinePicker({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [now] = useState(() => Date.now());
  const todayStart = startOfDay(now);
  const todayDate = new Date(todayStart);

  const preset = value ? deadlinePresetFor(value) : null;
  const current = value ? new Date(value) : null;
  const hour24 = current ? current.getHours() : 18;
  const minute = current ? current.getMinutes() : 0;
  const { hour12, period } = to12Hour(hour24);
  const isLaterSelected =
    value !== null &&
    startOfDay(value) > addDays(todayStart, 2);

  const [showCalendar, setShowCalendar] = useState(isLaterSelected);
  const [viewYear, setViewYear] = useState(
    current ? current.getFullYear() : todayDate.getFullYear(),
  );
  const [viewMonth, setViewMonth] = useState(
    current ? current.getMonth() : todayDate.getMonth(),
  );

  const [hourText, setHourText] = useState(String(hour12));
  const [minuteText, setMinuteText] = useState(String(minute).padStart(2, '0'));
  const [prevValue, setPrevValue] = useState(value);

  if (value !== prevValue) {
    setPrevValue(value);
    if (value) {
      const d = new Date(value);
      const t = to12Hour(d.getHours());
      setHourText(String(t.hour12));
      setMinuteText(String(d.getMinutes()).padStart(2, '0'));
    }
  }

  function applyClock(nextHour24: number, nextMinute: number) {
    const baseDay = value ? startOfDay(value) : todayStart;
    const d = new Date(baseDay);
    d.setHours(nextHour24, Math.min(59, Math.max(0, nextMinute)), 0, 0);
    onChange(d.getTime());
  }

  function chooseDay(next: DeadlinePreset | null) {
    haptics.select();
    setShowCalendar(false);
    if (next === null) {
      onChange(null);
      return;
    }
    const base = new Date(deadlineForPreset(next, hour24));
    base.setMinutes(minute, 0, 0);
    onChange(base.getTime());
  }

  function openLater() {
    haptics.select();
    const nextOpen = !showCalendar;
    setShowCalendar(nextOpen);
    if (nextOpen && !value) {
      const target = addDays(todayStart, 3);
      const d = new Date(target);
      d.setHours(hour24, minute, 0, 0);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
      onChange(d.getTime());
    }
  }

  function chooseExactDate(dayMs: number) {
    if (startOfDay(dayMs) < todayStart) return;
    haptics.select();
    const d = new Date(startOfDay(dayMs));
    d.setHours(hour24, minute, 0, 0);
    onChange(d.getTime());
  }

  function shiftMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1);
    const minMonth = new Date(todayDate.getFullYear(), todayDate.getMonth(), 1);
    if (next < minMonth) return;
    haptics.select();
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function choosePresetHour(nextHour24: number) {
    haptics.select();
    const t = to12Hour(nextHour24);
    setHourText(String(t.hour12));
    setMinuteText('00');
    applyClock(nextHour24, 0);
  }

  function onChangeHour(raw: string) {
    const clean = raw.replace(/[^0-9]/g, '').slice(0, 2);
    setHourText(clean);
    const num = Number(clean);
    if (clean.length > 0 && Number.isFinite(num) && num >= 1 && num <= 12) {
      applyClock(to24Hour(num, period), minute);
    }
  }

  function onChangeMinute(raw: string) {
    const clean = raw.replace(/[^0-9]/g, '').slice(0, 2);
    setMinuteText(clean);
    const num = Number(clean);
    if (clean.length > 0 && Number.isFinite(num) && num >= 0 && num <= 59) {
      applyClock(hour24, num);
    }
  }

  function onTogglePeriod(nextPeriod: 'AM' | 'PM') {
    haptics.select();
    const parsedHour = Number(hourText);
    const safeHour12 =
      Number.isFinite(parsedHour) && parsedHour >= 1 && parsedHour <= 12 ? parsedHour : hour12;
    applyClock(to24Hour(safeHour12, nextPeriod), minute);
  }

  // Build Monday-first forward-only month grid.
  const firstOfMonth = new Date(viewYear, viewMonth, 1).getTime();
  const lastOfMonth = new Date(viewYear, viewMonth + 1, 0).getTime();
  const gridStart = startOfWeek(firstOfMonth);
  const canGoPrev =
    viewYear > todayDate.getFullYear() || viewMonth > todayDate.getMonth();

  const weeks: { ms: number; num: number; inMonth: boolean; isPast: boolean; isSelected: boolean }[][] = [];
  let cursor = gridStart;
  const selectedStart = value ? startOfDay(value) : null;
  while (cursor <= lastOfMonth || weeks.length < 4) {
    const row = [];
    for (let col = 0; col < 7; col += 1) {
      const ms = addDays(cursor, col);
      const d = new Date(ms);
      row.push({
        ms,
        num: d.getDate(),
        inMonth: d.getMonth() === viewMonth && d.getFullYear() === viewYear,
        isPast: ms < todayStart,
        isSelected: selectedStart !== null && ms === selectedStart,
      });
    }
    weeks.push(row);
    cursor = addDays(cursor, 7);
    if (cursor > lastOfMonth && weeks.length >= 4) break;
  }

  return (
    <View>
      <AppText variant="eyebrow" tone="faint">
        DUE DAY
      </AppText>
      <View style={styles.row}>
        <Chip label="None" selected={value === null} onPress={() => chooseDay(null)} />
        {DEADLINE_PRESETS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={!showCalendar && preset === option.value}
            onPress={() => chooseDay(option.value)}
          />
        ))}
        <Chip
          label="Later"
          selected={showCalendar || isLaterSelected}
          onPress={openLater}
        />
      </View>

      {showCalendar ? (
        <View
          style={[
            styles.calendarCard,
            squircle(radii.row),
            { backgroundColor: colors.panel, borderColor: colors.borderStrong },
          ]}
        >
          <View style={styles.monthBar}>
            <View style={!canGoPrev ? styles.navDisabled : undefined} pointerEvents={canGoPrev ? 'auto' : 'none'}>
              <IconButton
                name="chevronLeft"
                label="Previous month"
                size={30}
                iconSize={14}
                bordered={false}
                tone="muted"
                onPress={() => shiftMonth(-1)}
              />
            </View>
            <AppText variant="baseStrong">{formatMonthYear(viewYear, viewMonth)}</AppText>
            <IconButton
              name="chevronRight"
              label="Next month"
              size={30}
              iconSize={14}
              bordered={false}
              tone="muted"
              onPress={() => shiftMonth(1)}
            />
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map((w, i) => (
              <AppText key={`wd-${i}`} variant="label" tone="faint" style={styles.weekLbl}>
                {w}
              </AppText>
            ))}
          </View>

          <View style={styles.calGrid}>
            {weeks.map((week, rIdx) => (
              <View key={`wk-${rIdx}`} style={styles.calRow}>
                {week.map((day) => (
                  <PressableScale
                    key={day.ms}
                    disabled={day.isPast}
                    onPress={() => chooseExactDate(day.ms)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: day.isSelected, disabled: day.isPast }}
                    accessibilityLabel={formatDeadlineQuiet(day.ms)}
                    scaleTo={0.9}
                    style={[
                      styles.calCell,
                      day.isSelected && { backgroundColor: colors.ink },
                      !day.isSelected && day.ms === todayStart && {
                        borderColor: colors.strong,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <AppText
                      variant={day.isSelected ? 'baseStrong' : 'label'}
                      tone={
                        day.isSelected
                          ? 'onInk'
                          : day.isPast || !day.inMonth
                            ? 'faint'
                            : 'strong'
                      }
                      style={day.isPast ? styles.pastText : undefined}
                    >
                      {day.num}
                    </AppText>
                  </PressableScale>
                ))}
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {value ? (
        <>
          <AppText variant="eyebrow" tone="faint" style={styles.timeEyebrow}>
            SET TIME
          </AppText>

          <View
            style={[
              styles.clockBox,
              squircle(radii.row),
              { backgroundColor: colors.panel, borderColor: colors.borderStrong },
            ]}
          >
            <View style={styles.clockInputs}>
              <TextInput
                value={hourText}
                onChangeText={onChangeHour}
                onBlur={() => {
                  const num = Number(hourText);
                  const safe =
                    Number.isFinite(num) && num >= 1 && num <= 12 ? num : hour12;
                  setHourText(String(safe));
                }}
                keyboardType="number-pad"
                maxLength={2}
                selectTextOnFocus
                placeholder="12"
                placeholderTextColor={colors.faint}
                selectionColor={colors.strong}
                accessibilityLabel="Hour"
                style={[
                  styles.clockField,
                  { backgroundColor: colors.tile, color: colors.strong },
                ]}
              />
              <AppText variant="section" tone="muted">
                :
              </AppText>
              <TextInput
                value={minuteText}
                onChangeText={onChangeMinute}
                onBlur={() => {
                  const num = Number(minuteText);
                  const safe =
                    Number.isFinite(num) && num >= 0 && num <= 59 ? num : minute;
                  setMinuteText(String(safe).padStart(2, '0'));
                }}
                keyboardType="number-pad"
                maxLength={2}
                selectTextOnFocus
                placeholder="00"
                placeholderTextColor={colors.faint}
                selectionColor={colors.strong}
                accessibilityLabel="Minute"
                style={[
                  styles.clockField,
                  { backgroundColor: colors.tile, color: colors.strong },
                ]}
              />
            </View>

            <View style={[styles.periodWrap, { backgroundColor: colors.tile }]}>
              {(['AM', 'PM'] as const).map((item) => {
                const selected = period === item;
                return (
                  <PressableScale
                    key={item}
                    onPress={() => onTogglePeriod(item)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={item}
                    scaleTo={0.93}
                    style={[
                      styles.periodBtn,
                      { backgroundColor: selected ? colors.ink : 'transparent' },
                    ]}
                  >
                    <AppText variant="label" tone={selected ? 'onInk' : 'muted'}>
                      {item}
                    </AppText>
                  </PressableScale>
                );
              })}
            </View>
          </View>

          <View style={styles.row}>
            {DEADLINE_HOURS.map((item) => (
              <Chip
                key={item}
                label={formatTimeOfDay(item, 0)}
                selected={hour24 === item && minute === 0}
                onPress={() => choosePresetHour(item)}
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
  calendarCard: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    marginTop: 4,
    marginBottom: 10,
    gap: 6,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekLbl: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
  },
  calGrid: {
    gap: 4,
  },
  calRow: {
    flexDirection: 'row',
    gap: 4,
  },
  calCell: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pastText: {
    opacity: 0.28,
  },
  navDisabled: {
    opacity: 0.25,
  },
  timeEyebrow: {
    marginTop: 6,
  },
  clockBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
    marginTop: 8,
    marginBottom: 4,
  },
  clockInputs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clockField: {
    width: 56,
    height: 46,
    borderRadius: 12,
    fontFamily: fonts.bold,
    fontSize: 20,
    lineHeight: 24,
    textAlign: 'center',
    textAlignVertical: 'center',
    paddingVertical: 0,
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  periodWrap: {
    flexDirection: 'row',
    borderRadius: 999,
    padding: 3,
    gap: 2,
  },
  periodBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  chip: {
    minHeight: 38,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: {
    marginTop: 2,
  },
});
