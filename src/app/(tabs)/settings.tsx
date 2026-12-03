import Constants from 'expo-constants';
import { useState, type ReactNode } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { Segmented } from '@/components/Segmented';
import { SoftSwitch } from '@/components/SoftSwitch';
import { formatTimeOfDay } from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import {
  cancelDailyReminder,
  ensureNotificationPermission,
  scheduleDailyReminder,
} from '@/lib/notifications';
import {
  DAILY_GOALS,
  DAILY_GOAL_CAPTIONS,
  REMINDER_TIMES,
  SESSION_CAPTIONS,
  SESSION_LENGTHS,
} from '@/lib/practice';
import { useStore } from '@/store';
import type { Appearance } from '@/store/types';
import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';

const APPEARANCE_OPTIONS: { value: Appearance; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function SettingsScreen() {
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [timeOpen, setTimeOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const { settings } = state;

  async function changeReminder(next: boolean) {
    haptics.select();

    if (!next) {
      actions.updateSettings({ reminderEnabled: false });
      await cancelDailyReminder();
      return;
    }

    const granted = await ensureNotificationPermission();
    if (!granted) {
      Alert.alert(
        'Notifications are off',
        'Allow notifications for Streak in your device settings to use a daily reminder.',
      );
      return;
    }

    try {
      await scheduleDailyReminder(settings.reminderHour, settings.reminderMinute);
      actions.updateSettings({ reminderEnabled: true });
    } catch {
      Alert.alert('Reminder unavailable', 'Streak could not schedule a reminder on this device.');
    }
  }

  async function chooseTime(hour: number, minute: number) {
    setTimeOpen(false);
    actions.updateSettings({ reminderHour: hour, reminderMinute: minute });
    haptics.select();

    if (!settings.reminderEnabled) return;
    try {
      await scheduleDailyReminder(hour, minute);
    } catch {
      Alert.alert('Reminder unavailable', 'Streak could not update the reminder on this device.');
    }
  }

  const version = Constants.expoConfig?.version ?? '1.1.0';

  return (
    <>
      <Screen bottomPadding={28}>
        <AppText variant="pageTitle" style={styles.pageTitle}>
          Settings
        </AppText>
        <AppText variant="base" tone="muted" style={styles.subtitle}>
          Make it fit your day.
        </AppText>

        <View style={[styles.card, { backgroundColor: colors.node, borderColor: colors.border }]}>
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
        </View>

        <View style={[styles.card, { backgroundColor: colors.node, borderColor: colors.border }]}>
          <AppText variant="section">Daily goal</AppText>
          <AppText variant="base" tone="muted" style={styles.cardCopy}>
            The focused minutes that keep the streak.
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

        <View style={[styles.card, { backgroundColor: colors.node, borderColor: colors.border }]}>
          <AppText variant="section">Focus length</AppText>
          <AppText variant="base" tone="muted" style={styles.cardCopy}>
            The default for a new session.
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

        <View style={[styles.card, { backgroundColor: colors.node, borderColor: colors.border }]}>
          <AppText variant="section">Reminder</AppText>
          <AppText variant="base" tone="muted" style={styles.cardCopy}>
            One quiet nudge, at your time.
          </AppText>
          <View style={[styles.rows, { borderTopColor: colors.border }]}>
            <Row
              first
              title="Daily reminder"
              detail="A note when the day is open."
              right={
                <SoftSwitch
                  value={settings.reminderEnabled}
                  onChange={(next) => {
                    void changeReminder(next);
                  }}
                  label="Daily reminder"
                />
              }
            />
            {settings.reminderEnabled ? (
              <Row
                title="Reminder time"
                onPress={() => {
                  haptics.select();
                  setTimeOpen(true);
                }}
                right={
                  <View style={styles.valueRow}>
                    <AppText variant="baseStrong" tone="text">
                      {formatTimeOfDay(settings.reminderHour, settings.reminderMinute)}
                    </AppText>
                    <Icon name="chevronDown" size={14} color={colors.faint} />
                  </View>
                }
              />
            ) : null}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.node, borderColor: colors.border }]}>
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
        </View>

        <View style={[styles.card, { backgroundColor: colors.node, borderColor: colors.border }]}>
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
        </View>

        <View style={styles.footer}>
          <AppText variant="base" tone="faint">
            Streak {version}
          </AppText>
        </View>
      </Screen>

      <BottomSheet visible={timeOpen} onClose={() => setTimeOpen(false)} title="Reminder time">
        {REMINDER_TIMES.map((time, index) => {
          const selected =
            time.hour === settings.reminderHour && time.minute === settings.reminderMinute;
          return (
            <PressableScale
              key={`${time.hour}:${time.minute}`}
              onPress={() => {
                void chooseTime(time.hour, time.minute);
              }}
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
              <AppText variant="baseStrong">{formatTimeOfDay(time.hour, time.minute)}</AppText>
              {selected ? (
                <Icon name="check" size={16} color={colors.accent} strokeWidth={2} />
              ) : null}
            </PressableScale>
          );
        })}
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
    marginTop: 3,
  },
  card: {
    marginTop: 18,
    borderWidth: 1,
    borderRadius: radii.dialog,
    padding: 20,
  },
  cardCopy: {
    marginTop: 5,
  },
  control: {
    marginTop: 16,
  },
  caption: {
    marginTop: 10,
  },
  rows: {
    marginTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    minHeight: 56,
    paddingVertical: 12,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowDetail: {
    marginTop: 1,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
