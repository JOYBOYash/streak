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
import { ProgressLine } from '@/components/ProgressLine';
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
      ? 'Long-press the Home Screen, tap +, choose Streak.'
      : Platform.OS === 'android'
        ? 'Long-press the Home Screen, choose Widgets.'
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
      : null
    : 'Name a task to fill this space.';
  const widgetFootLeft = widget.hasStep
    ? widget.isChain
      ? `${widget.stepsDone} of ${widget.stepCount} steps`
      : `${widget.minutesToday} of ${widget.goalMinutes} min today`
    : `${widget.minutesToday} of ${widget.goalMinutes} min today`;
  const widgetFootRight = widget.goalMet
    ? 'Kept'
    : `${Math.max(0, widget.goalMinutes - widget.minutesToday)} min left`;

  return (
    <>
      <Screen bottomPadding={112}>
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

        <ListGroup title="Widget">
          <View style={styles.widgetStage}>
            <View
              style={[
                styles.widgetPreview,
                squircle(18),
                depthStyle(scheme, 'card'),
                { backgroundColor: colors.node, borderColor: colors.border },
              ]}
            >
              <View style={styles.widgetTop}>
                <View style={styles.widgetBrand}>
                  <Icon name="flame" size={13} color={colors.strong} strokeWidth={2} />
                  <AppText variant="eyebrow" tone="faint">
                    STREAK
                  </AppText>
                </View>
                <AppText variant="baseStrong" tone="strong">
                  {widget.streak} {widget.streak === 1 ? 'day' : 'days'}
                </AppText>
              </View>

              {widgetEyebrow ? (
                <AppText variant="eyebrow" tone="faint" style={styles.widgetEyebrow}>
                  {widgetEyebrow}
                </AppText>
              ) : null}

              <AppText
                variant="taskTitleSmall"
                numberOfLines={1}
                style={[
                  styles.widgetTitle,
                  widgetEyebrow ? styles.widgetTitleTight : null,
                ]}
              >
                {widget.hasStep ? widget.stepTitle : 'One thing at a time.'}
              </AppText>
              {widgetDetail ? (
                <AppText variant="base" tone="faint" numberOfLines={1}>
                  {widgetDetail}
                </AppText>
              ) : null}

              <View style={styles.widgetMeter}>
                <ProgressLine progress={widgetProgress} height={3} />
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
        message="Tasks, chains and sessions are cleared. Settings stay. This can't be undone."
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
  },
  widgetPreview: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.card,
    padding: 16,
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
  widgetTitle: {
    marginTop: 12,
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
