import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Icon } from '@/components/Icon';
import { ListGroup, ListRow } from '@/components/List';
import { PressableScale } from '@/components/PressableScale';
import { RingProgress } from '@/components/RingProgress';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { SliderField } from '@/components/SliderField';
import { SoftSwitch } from '@/components/SoftSwitch';
import { formatTimeOfDay } from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import { ensureNotificationPermission } from '@/lib/notifications';
import {
  DAILY_GOAL_MAX,
  DAILY_GOAL_MIN,
  DAILY_GOAL_STEP,
  EVENING_REMINDER_TIMES,
  MORNING_REMINDER_TIMES,
  SESSION_MAX,
  SESSION_MIN,
  SESSION_STEP,
} from '@/lib/practice';
import { buildWidgetProps } from '@/lib/widgetSync';
import { useStore } from '@/store';
import type { Appearance } from '@/store/types';
import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';

const APPEARANCE_OPTIONS: { value: Appearance; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

type ReminderKind = 'morning' | 'evening';

export default function SettingsScreen() {
  const { state, actions } = useStore();
  const { colors, scheme } = useTheme();
  const haptics = useHaptics();
  const [timeSheet, setTimeSheet] = useState<ReminderKind | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const { settings } = state;
  const widget = buildWidgetProps(state);

  async function toggleReminder(kind: ReminderKind, next: boolean) {
    haptics.select();
    const patch =
      kind === 'morning'
        ? { reminderEnabled: next }
        : { eveningReminderEnabled: next };

    if (!next) {
      actions.updateSettings(patch);
      return;
    }

    const granted = await ensureNotificationPermission();
    if (!granted) {
      Alert.alert(
        'Notifications are off',
        'Allow notifications for Streak in your device settings, then try again.',
      );
      return;
    }

    actions.updateSettings(patch);
  }

  function chooseTime(hour: number, minute: number) {
    if (!timeSheet) return;
    haptics.select();
    actions.updateSettings(
      timeSheet === 'morning'
        ? { reminderHour: hour, reminderMinute: minute }
        : { eveningReminderHour: hour, eveningReminderMinute: minute },
    );
    setTimeSheet(null);
  }

  const version = Constants.expoConfig?.version ?? '1.3.0';
  const widgetHelp =
    Platform.OS === 'ios'
      ? 'Long-press the Home Screen, tap +, choose Streak.'
      : Platform.OS === 'android'
        ? 'Long-press the Home Screen, choose Widgets.'
        : 'Widgets appear in the iOS and Android app.';
  const widgetProgress = widget.hasStep ? widget.progress : widget.goalMet ? 1 : 0;
  const widgetLeftMin = Math.max(0, widget.goalMinutes - widget.minutesToday);

  return (
    <>
      <Screen bottomPadding={126}>
        <AppText variant="pageTitle" style={styles.pageTitle}>
          Settings
        </AppText>

        <ListGroup title="Reminders" style={styles.firstGroup}>
          <ReminderRow
            label="Morning"
            time={formatTimeOfDay(settings.reminderHour, settings.reminderMinute)}
            value={settings.reminderEnabled}
            onToggle={(next) => {
              void toggleReminder('morning', next);
            }}
            onTime={() => {
              haptics.select();
              setTimeSheet('morning');
            }}
          />
          <ReminderRow
            label="Evening"
            detail="Only if the goal is open"
            time={formatTimeOfDay(
              settings.eveningReminderHour,
              settings.eveningReminderMinute,
            )}
            value={settings.eveningReminderEnabled}
            onToggle={(next) => {
              void toggleReminder('evening', next);
            }}
            onTime={() => {
              haptics.select();
              setTimeSheet('evening');
            }}
            last
          />
        </ListGroup>

        <ListGroup title="Focus">
          <View style={styles.sliders}>
            <SliderField
              label="Daily goal"
              value={settings.dailyGoalMinutes}
              min={DAILY_GOAL_MIN}
              max={DAILY_GOAL_MAX}
              step={DAILY_GOAL_STEP}
              formatValue={(value) => `${value} min`}
              accessibilityLabel="Daily goal"
              onChange={(value) => {
                haptics.select();
                actions.updateSettings({ dailyGoalMinutes: value });
              }}
            />
            <View style={[styles.fieldRule, { backgroundColor: colors.border }]} />
            <View style={styles.goalDaysBlock}>
              <View style={styles.goalDaysHead}>
                <AppText variant="label" tone="muted">
                  Goal days
                </AppText>
                <AppText variant="baseStrong" tone="strong">
                  {settings.goalDays.length === 7
                    ? 'Every day'
                    : `${settings.goalDays.length} days / wk`}
                </AppText>
              </View>
              <View style={styles.goalDaysRow}>
                {[
                  { day: 1, label: 'M', name: 'Monday' },
                  { day: 2, label: 'T', name: 'Tuesday' },
                  { day: 3, label: 'W', name: 'Wednesday' },
                  { day: 4, label: 'T', name: 'Thursday' },
                  { day: 5, label: 'F', name: 'Friday' },
                  { day: 6, label: 'S', name: 'Saturday' },
                  { day: 0, label: 'S', name: 'Sunday' },
                ].map((item) => {
                  const active = settings.goalDays.includes(item.day);
                  return (
                    <PressableScale
                      key={item.day}
                      onPress={() => {
                        haptics.select();
                        const next = active
                          ? settings.goalDays.length > 1
                            ? settings.goalDays.filter((d) => d !== item.day)
                            : settings.goalDays
                          : [...settings.goalDays, item.day].sort((a, b) => a - b);
                        actions.updateSettings({ goalDays: next });
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`${item.name}${active ? ', active goal day' : ''}`}
                      scaleTo={0.9}
                      style={[
                        styles.goalDayPill,
                        {
                          backgroundColor: active ? colors.ink : colors.tile,
                          borderColor: active ? colors.ink : colors.border,
                        },
                      ]}
                    >
                      <AppText
                        variant="label"
                        tone={active ? 'onInk' : 'muted'}
                      >
                        {item.label}
                      </AppText>
                    </PressableScale>
                  );
                })}
              </View>
            </View>
            <View style={[styles.fieldRule, { backgroundColor: colors.border }]} />
            <SliderField
              label="Default timer"
              value={settings.lastDuration}
              min={SESSION_MIN}
              max={SESSION_MAX}
              step={SESSION_STEP}
              formatValue={(value) => `${value} min`}
              accessibilityLabel="Default timer"
              onChange={(value) => {
                haptics.select();
                actions.updateSettings({ lastDuration: value });
              }}
            />
          </View>
        </ListGroup>

        <ListGroup title="Appearance">
          <View style={styles.segmentWrap}>
            <Segmented
              label="Appearance"
              options={APPEARANCE_OPTIONS}
              value={settings.appearance}
              onChange={(value) => {
                haptics.select();
                actions.updateSettings({ appearance: value });
              }}
            />
          </View>
        </ListGroup>

        <ListGroup title="Widgets">
          <View style={styles.widgetStage}>
            {/* Widget 1: Next Task Focus Card (real bar + Start pill) */}
            <View
              style={[
                styles.widgetPreview,
                squircle(24),
                depthStyle(scheme, 'hero'),
                { backgroundColor: '#161616', borderColor: '#2a2a2a' },
              ]}
            >
              <View style={styles.widgetBodyRow}>
                <View style={styles.widgetCopy}>
                  <AppText variant="eyebrow" style={{ fontSize: 10, color: '#FF6B1A' }}>
                    {widget.goalMet ? 'DAY KEPT' : widget.hasStep ? 'NEXT TASK' : 'DAILY GOAL'}
                  </AppText>
                  <AppText variant="taskTitleSmall" style={{ color: '#f5f5f5' }} numberOfLines={1}>
                    {widget.hasStep ? widget.stepTitle : 'Pick one thing'}
                  </AppText>
                </View>
                <AppText variant="section" style={{ color: '#f5f5f5' }}>
                  {widget.goalMet ? '✓' : `${widgetLeftMin}m`}
                </AppText>
              </View>

              <View style={styles.barWrap}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${Math.round(widgetProgress * 100)}%`,
                        backgroundColor: '#FF6B1A',
                      },
                    ]}
                  />
                </View>
                <View style={styles.widgetFoot}>
                  <AppText variant="label" style={{ color: '#9e9e9e' }}>
                    {widget.hasStep && widget.isChain
                      ? `${widget.stepsDone} of ${widget.stepCount} steps done`
                      : `${widget.minutesToday} of ${widget.goalMinutes} min today`}
                  </AppText>
                  <AppText variant="label" style={{ color: '#f5f5f5' }}>
                    {Math.round(widgetProgress * 100)}%
                  </AppText>
                </View>
              </View>

              <View style={styles.widgetFoot}>
                <AppText variant="label" style={{ color: '#c4c4c4' }}>
                  {widget.streak} {widget.streak === 1 ? 'day' : 'days'} streak
                </AppText>
                <View style={styles.widgetStartPill}>
                  <AppText variant="label" style={{ color: '#121212' }}>
                    {widget.goalMet ? 'Open' : 'Start ›'}
                  </AppText>
                </View>
              </View>
            </View>

            {/* Widget 2: Daily Streak & Goal Ring */}
            <View
              style={[
                styles.statusWidget,
                squircle(24),
                depthStyle(scheme, 'card'),
                { backgroundColor: '#161616', borderColor: '#2a2a2a' },
              ]}
            >
              <View style={styles.statusLeft}>
                <AppText variant="eyebrow" style={{ fontSize: 10, color: '#FF6B1A' }}>
                  {widget.goalMet ? 'STREAK SAFE' : 'DAILY STREAK'}
                </AppText>
                <View style={styles.ticketNumRow}>
                  <AppText variant="stat" style={{ color: '#f5f5f5' }}>
                    {widget.streak}
                  </AppText>
                  <AppText variant="base" style={{ color: '#a3a3a3' }}>
                    {widget.streak === 1 ? 'day' : 'days'}
                  </AppText>
                </View>
                <AppText variant="label" style={{ color: '#a3a3a3' }} numberOfLines={1}>
                  {widget.goalMet
                    ? `${widget.minutesToday} min done today`
                    : `${widgetLeftMin}m left · ${widget.hasStep ? widget.stepTitle : 'Daily goal'}`}
                </AppText>
              </View>

              <View style={styles.statusRight}>
                <RingProgress progress={Math.max(0.03, widgetProgress)} size={54} strokeWidth={5} inverted>
                  <AppText variant="label" style={{ fontSize: 11, color: '#f5f5f5' }}>
                    {Math.round(widgetProgress * 100)}%
                  </AppText>
                </RingProgress>
                <AppText variant="eyebrow" style={{ fontSize: 9.5, color: '#a3a3a3' }}>
                  {widget.goalMet ? 'DONE' : 'TODAY'}
                </AppText>
              </View>
            </View>
          </View>
          <View style={[styles.widgetNote, { borderTopColor: colors.border }]}>
            <AppText variant="base" tone="muted">
              {widgetHelp}
            </AppText>
          </View>
        </ListGroup>

        <ListGroup title="Device">
          <ListRow
            label="Keep screen awake"
            right={
              <SoftSwitch
                value={settings.keepAwake}
                onChange={(value) => {
                  haptics.select();
                  actions.updateSettings({ keepAwake: value });
                }}
                label="Keep screen awake"
              />
            }
          />
          <ListRow
            label="15-min check-in"
            right={
              <SoftSwitch
                value={settings.checkInEnabled}
                onChange={(value) => {
                  haptics.select();
                  actions.updateSettings({ checkInEnabled: value });
                }}
                label="15-min check-in"
              />
            }
          />
          <ListRow
            label="Haptics"
            last
            right={
              <SoftSwitch
                value={settings.haptics}
                onChange={(value) => {
                  haptics.select();
                  actions.updateSettings({ haptics: value });
                }}
                label="Haptics"
              />
            }
          />
        </ListGroup>

        <ListGroup title="More">
          <ListRow
            label="How Streak works"
            onPress={() => {
              haptics.select();
              router.push('/how-it-works');
            }}
            showChevron
          />
          <ListRow
            label="Reset everything"
            last
            onPress={() => {
              haptics.select();
              setResetOpen(true);
            }}
            showChevron
          />
        </ListGroup>

        <View style={styles.footer}>
          <AppText variant="base" tone="faint">
            Streak {version}
          </AppText>
        </View>
      </Screen>

      <BottomSheet
        visible={timeSheet !== null}
        onClose={() => setTimeSheet(null)}
        title={timeSheet === 'morning' ? 'Morning reminder' : 'Evening reminder'}
        scroll
      >
        <ListGroup style={styles.timeGroup}>
          {timeSheet
            ? (timeSheet === 'morning'
                ? MORNING_REMINDER_TIMES
                : EVENING_REMINDER_TIMES
              ).map((time, index, list) => {
                const selected =
                  timeSheet === 'morning'
                    ? time.hour === settings.reminderHour &&
                      time.minute === settings.reminderMinute
                    : time.hour === settings.eveningReminderHour &&
                      time.minute === settings.eveningReminderMinute;
                return (
                  <ListRow
                    key={`${time.hour}:${time.minute}`}
                    label={formatTimeOfDay(time.hour, time.minute)}
                    onPress={() => chooseTime(time.hour, time.minute)}
                    right={
                      selected ? (
                        <Icon name="check" size={18} color={colors.strong} strokeWidth={2} />
                      ) : undefined
                    }
                    last={index === list.length - 1}
                  />
                );
              })
            : null}
        </ListGroup>
      </BottomSheet>

      <ConfirmSheet
        visible={resetOpen}
        title="Reset everything?"
        message="Tasks, chains, sessions, and settings are cleared. You'll restart from onboarding. This can't be undone."
        primaryLabel="Reset everything"
        primaryStyle="danger"
        secondaryLabel="Keep everything"
        onPrimary={() => {
          setResetOpen(false);
          actions.resetPractice();
        }}
        onSecondary={() => setResetOpen(false)}
        onClose={() => setResetOpen(false)}
      />
    </>
  );
}

function ReminderRow({
  label,
  detail,
  time,
  value,
  onToggle,
  onTime,
  last = false,
}: {
  label: string;
  detail?: string;
  time: string;
  value: boolean;
  onToggle: (value: boolean) => void;
  onTime: () => void;
  last?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.reminderRow,
        !last && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <PressableScale
        onPress={onTime}
        accessibilityRole="button"
        accessibilityLabel={`${label} reminder at ${time}. Change time.`}
        style={styles.reminderMain}
        pressedStyle={styles.pressed}
        scaleTo={0.995}
      >
        <View style={styles.reminderText}>
          <AppText variant="body" tone="strong">
            {label}
          </AppText>
          {detail ? (
            <AppText variant="base" tone="faint">
              {detail}
            </AppText>
          ) : null}
        </View>
        <AppText variant="body" tone="faint">
          {time}
        </AppText>
        <Icon name="chevronDown" size={14} color={colors.faint} />
      </PressableScale>
      <SoftSwitch value={value} onChange={onToggle} label={`${label} reminder`} />
    </View>
  );
}

const styles = StyleSheet.create({
  pageTitle: {
    marginTop: 4,
    marginBottom: 20,
  },
  firstGroup: {
    marginTop: 0,
  },
  sliders: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  fieldRule: {
    height: StyleSheet.hairlineWidth,
  },
  goalDaysBlock: {
    gap: 10,
  },
  goalDaysHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalDaysRow: {
    flexDirection: 'row',
    gap: 6,
  },
  goalDayPill: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 40,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentWrap: {
    padding: 12,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 16,
    paddingRight: 10,
    minHeight: 56,
  },
  reminderMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 54,
  },
  reminderText: {
    flex: 1,
    gap: 1,
  },
  widgetStage: {
    padding: 14,
    gap: 12,
  },
  barWrap: {
    gap: 6,
  },
  barTrack: {
    width: '100%',
    height: 8,
    borderRadius: 999,
    backgroundColor: '#303030',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  widgetStartPill: {
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusWidget: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    borderWidth: 1,
    padding: 18,
  },
  statusLeft: {
    flex: 1,
    gap: 3,
  },
  statusRight: {
    alignItems: 'center',
    gap: 5,
  },
  ticketNumRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  widgetPreview: {
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  widgetBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  widgetCopy: {
    flex: 1,
    gap: 2,
  },
  widgetFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  widgetNote: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  timeGroup: {
    marginTop: 4,
    marginBottom: 6,
  },
  footer: {
    marginTop: 28,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
