import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { Card } from '@/components/Card';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Icon, type IconName } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { ProgressLine } from '@/components/ProgressLine';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { SoftSwitch } from '@/components/SoftSwitch';
import { formatTimeOfDay } from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import { ensureNotificationPermission } from '@/lib/notifications';
import {
  DAILY_GOALS,
  DAILY_GOAL_CAPTIONS,
  EVENING_REMINDER_TIMES,
  MORNING_REMINDER_TIMES,
  SESSION_CAPTIONS,
  SESSION_LENGTHS,
} from '@/lib/practice';
import { buildWidgetProps } from '@/lib/widgetSync';
import { useStore } from '@/store';
import type { Appearance } from '@/store/types';
import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';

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
      ? 'Touch and hold the Home Screen, tap +, then choose Streak.'
      : Platform.OS === 'android'
        ? 'Touch and hold the Home Screen, tap Widgets, then choose Streak.'
        : 'Widgets appear in the iOS and Android app.';
  const widgetProgress = widget.hasStep ? widget.progress : widget.goalMet ? 1 : 0;
  const widgetEyebrow = widget.hasStep
    ? widget.isChain
      ? `STEP ${widget.stepIndex} OF ${widget.stepCount}`
      : 'ONE THING'
    : null;
  const widgetDetail = widget.hasStep
    ? widget.isChain
      ? widget.chainTitle
      : 'One thing at a time.'
    : 'Name the first step to fill this space.';
  const widgetFootLeft = widget.hasStep
    ? widget.isChain
      ? `${widget.stepsDone} of ${widget.stepCount} steps`
      : `${widget.minutesToday} of ${widget.goalMinutes} min today`
    : widget.goalMet
      ? `${widget.minutesToday} min today · kept`
      : `${widget.minutesToday} of ${widget.goalMinutes} min today`;
  const widgetFootRight = widget.goalMet
    ? 'Kept'
    : `${Math.max(0, widget.goalMinutes - widget.minutesToday)} min left`;

  return (
    <>
      <Screen bottomPadding={124}>
        <AppText variant="pageTitle" style={styles.pageTitle}>
          Settings
        </AppText>
        <AppText variant="body" tone="muted" style={styles.subtitle}>
          Make it fit your day.
        </AppText>

        <Card style={styles.card}>
          <View style={styles.cardHead}>
            <View style={[styles.headIcon, { backgroundColor: colors.accentSoft }]}>
              <Icon name="bell" size={18} color={colors.accent} />
            </View>
            <View style={styles.headText}>
              <AppText variant="section">Reminders</AppText>
              <AppText variant="base" tone="muted" style={styles.cardCopy}>
                A nudge, not a nag. One note to begin, one to save the day.
              </AppText>
            </View>
          </View>

          <View style={[styles.rows, { borderTopColor: colors.border }]}>
            <ReminderRow
              first
              icon="sun"
              title="Morning nudge"
              detail="a small start"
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
              icon="moon"
              title="Evening save"
              detail="only if the goal is open"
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
            />
          </View>

          <AppText variant="base" tone="faint" style={styles.note}>
            If notifications are off, Streak asks when you turn a reminder on.
          </AppText>
        </Card>

        <Card style={styles.card}>
          <AppText variant="section">Practice</AppText>
          <AppText variant="base" tone="muted" style={styles.cardCopy}>
            The size of a normal day.
          </AppText>

          <View style={[styles.fields, { borderTopColor: colors.border }]}>
            <View style={styles.field}>
              <AppText variant="eyebrow" tone="faint">
                DAILY GOAL
              </AppText>
              <View style={styles.control}>
                <Segmented
                  label="Daily goal"
                  options={DAILY_GOALS.map((value) => ({ value, label: `${value} min` }))}
                  value={settings.dailyGoalMinutes}
                  onChange={(value) => {
                    haptics.select();
                    actions.updateSettings({ dailyGoalMinutes: value });
                  }}
                />
              </View>
              <AppText variant="base" tone="faint" style={styles.caption}>
                {DAILY_GOAL_CAPTIONS[settings.dailyGoalMinutes] ?? 'A small daily promise.'}
              </AppText>
            </View>

            <View
              style={[
                styles.field,
                styles.fieldBorder,
                { borderTopColor: colors.border },
              ]}
            >
              <AppText variant="eyebrow" tone="faint">
                FOCUS LENGTH
              </AppText>
              <View style={styles.control}>
                <Segmented
                  label="Focus length"
                  options={SESSION_LENGTHS.map((value) => ({ value, label: `${value} min` }))}
                  value={settings.lastDuration}
                  onChange={(value) => {
                    haptics.select();
                    actions.updateSettings({ lastDuration: value });
                  }}
                />
              </View>
              <AppText variant="base" tone="faint" style={styles.caption}>
                {SESSION_CAPTIONS[settings.lastDuration]}
              </AppText>
            </View>
          </View>
        </Card>

        <Card style={styles.card}>
          <AppText variant="section">Appearance</AppText>
          <AppText variant="base" tone="muted" style={styles.cardCopy}>
            Follow the device, or hold one look.
          </AppText>
          <View style={styles.control}>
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
          <AppText variant="base" tone="faint" style={styles.caption}>
            {settings.appearance === 'system'
              ? 'Following your device.'
              : settings.appearance === 'light'
                ? 'Always light.'
                : 'Always dark.'}
          </AppText>
        </Card>

        <Card style={styles.card}>
          <View style={styles.cardHead}>
            <View style={[styles.headIcon, { backgroundColor: colors.accentSoft }]}>
              <Icon name="layout" size={18} color={colors.accent} />
            </View>
            <View style={styles.headText}>
              <AppText variant="section">Home screen widget</AppText>
              <AppText variant="base" tone="muted" style={styles.cardCopy}>
                The open chain, the first step, and the days you have kept.
              </AppText>
            </View>
          </View>

          <View style={[styles.widgetStage, { backgroundColor: colors.tile }]}>
            <View
              style={[
                styles.widgetPreview,
                {
                  backgroundColor: colors.node,
                  borderColor: colors.border,
                  ...(Platform.OS === 'web'
                    ? {
                        boxShadow: `0 5px 10px ${
                          scheme === 'dark'
                            ? 'rgba(0, 0, 0, 0.2)'
                            : 'rgba(74, 70, 60, 0.06)'
                        }`,
                      }
                    : {
                        shadowColor: scheme === 'dark' ? '#000000' : '#4a463c',
                        shadowOpacity: scheme === 'dark' ? 0.2 : 0.06,
                        shadowRadius: 10,
                        shadowOffset: { width: 0, height: 5 },
                      }),
                },
              ]}
            >
              <View style={styles.widgetTop}>
                <View style={styles.widgetBrand}>
                  <Icon name="flame" size={13} color={colors.accent} />
                  <AppText variant="eyebrow" tone="accent">
                    STREAK
                  </AppText>
                </View>
                <View style={styles.widgetStreak}>
                  <AppText variant="baseStrong">{widget.streak}</AppText>
                  <AppText variant="base" tone="faint">
                    {widget.streak === 1 ? 'day' : 'days'}
                  </AppText>
                </View>
              </View>

              {widgetEyebrow ? (
                <AppText variant="eyebrow" tone="faint" style={styles.widgetEyebrow}>
                  {widgetEyebrow}
                </AppText>
              ) : null}

              <AppText
                variant="taskTitleSmall"
                numberOfLines={1}
                style={[styles.widgetTitle, widgetEyebrow ? styles.widgetTitleTight : null]}
              >
                {widget.hasStep ? widget.stepTitle : 'One thing at a time.'}
              </AppText>
              <AppText variant="base" tone="faint" numberOfLines={1}>
                {widgetDetail}
              </AppText>

              <View style={styles.widgetMeter}>
                <ProgressLine progress={widgetProgress} height={4} />
              </View>
              <View style={styles.widgetFoot}>
                <AppText variant="base" tone="faint">
                  {widgetFootLeft}
                </AppText>
                <AppText variant="base" tone="faint">
                  {widgetFootRight}
                </AppText>
              </View>
            </View>
          </View>

          <View style={[styles.widgetNote, { borderTopColor: colors.border }]}>
            <Icon name="info" size={16} color={colors.faint} />
            <View style={styles.widgetNoteText}>
              <AppText variant="base" tone="muted">
                {widgetHelp}
              </AppText>
              <AppText variant="base" tone="faint" style={styles.widgetNoteSecond}>
                Updates when you open Streak and after each session.
              </AppText>
            </View>
          </View>
        </Card>

        <Card style={styles.linkCard} padded={false}>
          <PressableScale
            onPress={() => {
              haptics.select();
              router.push('/how-it-works');
            }}
            accessibilityRole="button"
            accessibilityLabel="How Streak works"
            style={styles.linkRow}
            pressedStyle={styles.pressed}
            scaleTo={0.99}
          >
            <View style={[styles.headIcon, { backgroundColor: colors.accentSoft }]}>
              <Icon name="info" size={18} color={colors.accent} />
            </View>
            <View style={styles.linkText}>
              <AppText variant="bodyStrong">How Streak works</AppText>
              <AppText variant="base" tone="faint">
                One thing, sessions, streaks, reminders, and the widget.
              </AppText>
            </View>
            <Icon name="chevronRight" size={16} color={colors.faint} />
          </PressableScale>
        </Card>

        <Card style={styles.card}>
          <AppText variant="section">Device</AppText>
          <View style={[styles.rows, { borderTopColor: colors.border }]}>
            <Row
              first
              title="Keep screen awake"
              detail="While a session is open."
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
            <Row
              title="Haptics"
              detail="A small tap for choices and completion."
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
          </View>
        </Card>

        <Card style={styles.card}>
          <AppText variant="section">Data</AppText>
          <AppText variant="base" tone="muted" style={styles.cardCopy}>
            Everything stays on this device. No account, no cloud.
          </AppText>
          <View style={[styles.rows, { borderTopColor: colors.border }]}>
            <Row
              first
              title="Reset everything"
              detail="Clear tasks, chains and sessions. Settings stay."
              onPress={() => {
                haptics.select();
                setResetOpen(true);
              }}
              titleTone="danger"
              right={<Icon name="chevronRight" size={16} color={colors.faint} />}
            />
          </View>
        </Card>

        <View style={styles.footer}>
          <AppText variant="base" tone="faint">
            Streak {version}
          </AppText>
        </View>
      </Screen>

      <BottomSheet
        visible={timeSheet !== null}
        onClose={() => setTimeSheet(null)}
        title={timeSheet === 'morning' ? 'Morning nudge time' : 'Evening save time'}
        description={
          timeSheet === 'morning'
            ? 'A note to begin, while the day is still open.'
            : 'Only sent when the daily goal has not been met.'
        }
        scroll
      >
        {timeSheet
          ? (timeSheet === 'morning'
              ? MORNING_REMINDER_TIMES
              : EVENING_REMINDER_TIMES
            ).map((time, index) => {
              const selected =
                timeSheet === 'morning'
                  ? time.hour === settings.reminderHour &&
                    time.minute === settings.reminderMinute
                  : time.hour === settings.eveningReminderHour &&
                    time.minute === settings.eveningReminderMinute;
              return (
                <PressableScale
                  key={`${time.hour}:${time.minute}`}
                  onPress={() => chooseTime(time.hour, time.minute)}
                  accessibilityRole="button"
                  accessibilityLabel={formatTimeOfDay(time.hour, time.minute)}
                  accessibilityState={{ selected }}
                  style={[
                    styles.timeRow,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.border,
                    },
                  ]}
                  pressedStyle={styles.pressed}
                >
                  <AppText variant="baseStrong">
                    {formatTimeOfDay(time.hour, time.minute)}
                  </AppText>
                  {selected ? (
                    <Icon name="check" size={16} color={colors.accent} strokeWidth={2} />
                  ) : null}
                </PressableScale>
              );
            })
          : null}
      </BottomSheet>

      <ConfirmSheet
        visible={resetOpen}
        title="Reset everything?"
        message="Tasks, chains and sessions will be cleared. Settings stay. This cannot be undone."
        primaryLabel="Reset everything"
        primaryStyle="danger"
        secondaryLabel="Keep everything"
        onPrimary={() => {
          actions.resetPractice();
          setResetOpen(false);
        }}
        onSecondary={() => setResetOpen(false)}
        onClose={() => setResetOpen(false)}
      />
    </>
  );
}

function ReminderRow({
  icon,
  title,
  detail,
  time,
  value,
  onToggle,
  onTime,
  first = false,
}: {
  icon: IconName;
  title: string;
  detail: string;
  time: string;
  value: boolean;
  onToggle: (value: boolean) => void;
  onTime: () => void;
  first?: boolean;
}) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.reminderRow,
        !first && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
        },
      ]}
    >
      <PressableScale
        onPress={onTime}
        accessibilityRole="button"
        accessibilityLabel={`${title} at ${time}. Change time.`}
        style={styles.reminderMain}
        pressedStyle={styles.pressed}
        scaleTo={0.99}
      >
        <View style={[styles.reminderIcon, { backgroundColor: colors.accentSoft }]}>
          <Icon name={icon} size={17} color={colors.accent} />
        </View>
        <View style={styles.reminderText}>
          <AppText variant="cardTitle" tone="strong">
            {title}
          </AppText>
          <AppText variant="base" tone="faint" numberOfLines={2} style={styles.reminderDetail}>
            {time} · {detail}
          </AppText>
        </View>
        <Icon name="chevronDown" size={14} color={colors.faint} />
      </PressableScale>
      <SoftSwitch value={value} onChange={onToggle} label={title} />
    </View>
  );
}

function Row({
  title,
  detail,
  right,
  onPress,
  first = false,
  titleTone = 'ink',
}: {
  title: string;
  detail?: string;
  right?: ReactNode;
  onPress?: () => void;
  first?: boolean;
  titleTone?: 'ink' | 'danger';
}) {
  const { colors } = useTheme();

  const content = (
    <View
      style={[
        styles.row,
        !first && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.border,
        },
      ]}
    >
      <View style={styles.rowText}>
        <AppText variant="cardTitle" tone={titleTone === 'danger' ? 'danger' : 'strong'}>
          {title}
        </AppText>
        {detail ? (
          <AppText variant="base" tone="faint" style={styles.rowDetail}>
            {detail}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      pressedStyle={styles.pressed}
      scaleTo={0.99}
    >
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pageTitle: {
    marginTop: 6,
  },
  subtitle: {
    marginTop: 5,
  },
  card: {
    marginTop: 18,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: {
    flex: 1,
  },
  cardCopy: {
    marginTop: 4,
  },
  rows: {
    marginTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    minHeight: 58,
    paddingVertical: 12,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowDetail: {
    marginTop: 1,
  },
  note: {
    marginTop: 12,
  },
  fields: {
    marginTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  field: {
    paddingTop: 16,
  },
  fieldBorder: {
    marginTop: 18,
    paddingTop: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  control: {
    marginTop: 12,
  },
  caption: {
    marginTop: 9,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 74,
    paddingVertical: 10,
  },
  reminderMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  reminderIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderText: {
    flex: 1,
  },
  reminderDetail: {
    marginTop: 1,
  },
  widgetStage: {
    marginTop: 18,
    borderRadius: radii.card,
    padding: 10,
  },
  widgetPreview: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 19,
    padding: 16,
    elevation: 1,
  },
  widgetTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  widgetBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  widgetStreak: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  widgetTitle: {
    marginTop: 14,
  },
  widgetTitleTight: {
    marginTop: 3,
  },
  widgetEyebrow: {
    marginTop: 12,
  },
  widgetMeter: {
    marginTop: 14,
  },
  widgetFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  widgetNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  widgetNoteText: {
    flex: 1,
  },
  widgetNoteSecond: {
    marginTop: 2,
  },
  linkCard: {
    marginTop: 18,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  linkText: {
    flex: 1,
    gap: 1,
  },
  footer: {
    marginTop: 32,
    alignItems: 'center',
  },
  timeRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pressed: {
    opacity: 0.55,
  },
});
