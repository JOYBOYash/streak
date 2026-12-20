import { useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button, IconButton, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { FadeUp } from '@/components/FadeUp';
import { HeroMotif } from '@/components/HeroMotif';
import { Icon } from '@/components/Icon';
import { LineInput } from '@/components/LineInput';
import { PressableScale } from '@/components/PressableScale';
import { SoftSwitch } from '@/components/SoftSwitch';
import { TimerTag } from '@/components/TimerTag';
import { formatTimeOfDay } from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import { ensureNotificationPermission } from '@/lib/notifications';
import { useStore } from '@/store';
import type { Settings } from '@/store/types';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { radii } from '@/theme/tokens';

const STEP_COUNT = 4;
const SUGGESTIONS = ['Write the first sentence', 'Open the application', 'Clear the desk'];

export default function WelcomeScreen() {
  const { actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [morning, setMorning] = useState(true);
  const [evening, setEvening] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const committed = useRef(false);

  const canContinue = step !== 2 || title.trim().length > 0;

  function goTo(next: number) {
    haptics.select();
    setStep(next);
  }

  function finish(patch?: Partial<Settings>) {
    if (committed.current) return;
    committed.current = true;

    const trimmed = title.trim();
    if (trimmed) {
      actions.addTask({ title: trimmed, steps: [] });
    }
    if (patch) {
      actions.updateSettings(patch);
    }
    actions.completeOnboarding();
  }

  async function turnOnReminders() {
    if (requesting) return;
    setRequesting(true);
    haptics.soft();
    const granted = await ensureNotificationPermission();

    if (granted) {
      finish({
        reminderEnabled: morning,
        eveningReminderEnabled: evening,
      });
      return;
    }

    setRequesting(false);
    Alert.alert(
      'Reminders are off',
      'You can turn them on any time in Settings.',
      [{ text: 'Continue', onPress: () => finish() }],
      { cancelable: false },
    );
  }

  const wantsReminders = morning || evening;

  const primaryLabel =
    step === 0
      ? 'Show me how'
      : step === 1
        ? 'Name my first thing'
        : step === 2
          ? 'Continue'
          : requesting
            ? 'Asking…'
            : wantsReminders
              ? 'Turn on reminders'
              : 'Finish';

  function onPrimary() {
    if (step < 2) {
      goTo(step + 1);
      return;
    }
    if (step === 2) {
      if (!canContinue) return;
      goTo(3);
      return;
    }
    if (!wantsReminders) {
      finish();
      return;
    }
    void turnOnReminders();
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.top}>
          {step > 0 ? (
            <IconButton
              name="arrowLeft"
              label="Back"
              size={38}
              iconSize={17}
              bordered={false}
              onPress={() => goTo(step - 1)}
            />
          ) : (
            <AppText variant="eyebrow" tone="accent">
              STREAK
            </AppText>
          )}

          <View style={styles.progressRow} accessibilityRole="progressbar">
            {Array.from({ length: STEP_COUNT }, (_, index) => (
              <View
                key={index}
                style={[
                  styles.progressBar,
                  {
                    backgroundColor: index <= step ? colors.accent : colors.border,
                  },
                ]}
              />
            ))}
          </View>

          {step < STEP_COUNT - 1 ? (
            <TextButton
              label="Skip"
              tone="muted"
              onPress={() => finish()}
              disabled={requesting}
            />
          ) : (
            <View style={styles.skipSpacer} />
          )}
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <FadeUp key={step} style={styles.step}>
            {step === 0 ? <HeroStep /> : null}
            {step === 1 ? <HowStep /> : null}
            {step === 2 ? <NameStep title={title} onChange={setTitle} onDone={onPrimary} /> : null}
            {step === 3 ? (
              <ReminderStep
                title={title}
                morning={morning}
                evening={evening}
                onMorning={setMorning}
                onEvening={setEvening}
                hour={8}
                minute={30}
                eveningHour={20}
                eveningMinute={0}
              />
            ) : null}
          </FadeUp>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            label={primaryLabel}
            onPress={onPrimary}
            disabled={!canContinue || requesting}
          />
          {step === 3 ? (
            <TextButton
              label="Not now"
              tone="muted"
              onPress={() => finish()}
              disabled={requesting}
              style={styles.notNow}
            />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function HeroStep() {
  const { colors } = useTheme();

  return (
    <View>
      <AppText variant="hero" style={styles.heroTitle}>
        Do one thing.{'\n'}Keep the day.
      </AppText>
      <AppText variant="body" tone="muted" style={styles.heroCopy}>
        Streak holds the next small step, times a quiet session, and turns
        every kept day into a chain you can see.
      </AppText>

      <Card style={styles.sampleCard} depth="hero" decor={<HeroMotif />}>
        <View style={styles.sampleTop}>
          <AppText variant="eyebrow" tone="accent">
            TODAY · 25 MIN
          </AppText>
          <View style={[styles.playDot, { backgroundColor: colors.accentSoft }]}>
            <Icon name="play" size={13} color={colors.accent} />
          </View>
        </View>
        <AppText variant="taskTitle" style={styles.sampleTitle}>
          Write the first sentence.
        </AppText>
        <View style={[styles.sampleUnderline, { backgroundColor: colors.accent }]} />
        <AppText variant="base" tone="faint">
          One step. That is enough to begin.
        </AppText>
      </Card>

      <View style={styles.quietRow}>
        <Icon name="timer" size={16} color={colors.faint} />
        <AppText variant="base" tone="faint">
          15, 25, or 50 minutes. Your pace.
        </AppText>
      </View>
    </View>
  );
}

function HowStep() {
  const { colors } = useTheme();
  const rows = [
    {
      icon: 'target' as const,
      title: 'Name one thing',
      detail: 'Not a list. The next physical step.',
    },
    {
      icon: 'timer' as const,
      title: 'Take a quiet session',
      detail: 'A timer, a small path, no feeds. When time is up, add a little or mark it done.',
    },
    {
      icon: 'chain' as const,
      title: 'Keep the chain',
      detail: 'Hit your daily goal and the chain grows.',
    },
  ];

  return (
    <View>
      <AppText variant="heroSmall" style={styles.stepTitle}>
        One thing. One session. One day.
      </AppText>
      <AppText variant="body" tone="muted" style={styles.stepCopy}>
        Streak only ever asks for the next step. The rest stays out of the way
        until you need it.
      </AppText>

      <Card style={styles.howCard}>
        {rows.map((row, index) => (
          <View
            key={row.title}
            style={[
              styles.howRow,
              index > 0 && {
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: colors.border,
              },
            ]}
          >
            <View style={[styles.howIcon, { backgroundColor: colors.accentSoft }]}>
              <Icon name={row.icon} size={18} color={colors.accent} />
            </View>
            <View style={styles.howText}>
              <AppText variant="bodyStrong">{row.title}</AppText>
              <AppText variant="base" tone="muted" style={styles.howDetail}>
                {row.detail}
              </AppText>
            </View>
            <AppText variant="base" tone="faint">
              {String(index + 1).padStart(2, '0')}
            </AppText>
          </View>
        ))}
      </Card>

      <Card style={styles.chainCard} depth="raised">
        <View style={styles.sampleTop}>
          <AppText variant="eyebrow" tone="accent">
            A CHAIN · 1 OF 3
          </AppText>
          <TimerTag minutes={25} tone="assigned" />
        </View>
        <AppText variant="taskTitleSmall" style={styles.chainTitle}>
          Send the first draft.
        </AppText>
        <View style={styles.chainSteps}>
          {['Read the brief', 'Send the first draft', 'Make one edit'].map((label, index) => (
            <View key={label} style={styles.chainStep}>
              <View
                style={[
                  styles.chainDot,
                  {
                    borderColor: index === 1 ? colors.accent : colors.borderStrong,
                    backgroundColor: index === 0 ? colors.accent : 'transparent',
                  },
                ]}
              >
                {index === 0 ? (
                  <Icon name="check" size={9} color={colors.onAccent} strokeWidth={2.4} />
                ) : null}
              </View>
              <AppText
                variant="base"
                tone={index === 0 ? 'faint' : index === 1 ? 'strong' : 'muted'}
                style={index === 0 ? styles.doneText : undefined}
              >
                {label}
              </AppText>
            </View>
          ))}
        </View>
      </Card>
    </View>
  );
}

function NameStep({
  title,
  onChange,
  onDone,
}: {
  title: string;
  onChange: (value: string) => void;
  onDone: () => void;
}) {
  const { colors } = useTheme();
  const haptics = useHaptics();

  return (
    <View>
      <AppText variant="heroSmall" style={styles.stepTitle}>
        What is your one thing?
      </AppText>
      <AppText variant="body" tone="muted" style={styles.stepCopy}>
        Small enough to start today. A sentence is enough.
      </AppText>

      <View style={styles.inputWrap}>
        <LineInput
          variant="title"
          value={title}
          onChangeText={onChange}
          placeholder="Write the first sentence"
          autoFocus
          returnKeyType="done"
          onSubmitEditing={onDone}
          maxLength={120}
          accessibilityLabel="Your first thing"
        />
      </View>

      <AppText variant="eyebrow" tone="faint" style={styles.suggestLabel}>
        OR PICK A SMALL START
      </AppText>
      <View style={styles.suggestions}>
        {SUGGESTIONS.map((suggestion) => (
          <PressableScale
            key={suggestion}
            onPress={() => {
              haptics.select();
              onChange(suggestion);
            }}
            accessibilityRole="button"
            accessibilityLabel={suggestion}
            style={[
              styles.suggestion,
              {
                borderColor: title === suggestion ? colors.accent : colors.borderStrong,
                backgroundColor:
                  title === suggestion ? colors.accentSoft : colors.node,
              },
            ]}
            pressedStyle={{ opacity: 0.7 }}
            scaleTo={0.97}
          >
            <AppText
              variant="base"
              tone={title === suggestion ? 'accent' : 'muted'}
            >
              {suggestion}
            </AppText>
          </PressableScale>
        ))}
      </View>

      <View style={styles.noteRow}>
        <Icon name="info" size={15} color={colors.faint} />
        <AppText variant="base" tone="faint" style={styles.noteText}>
          You can add steps or turn this into a chain later.
        </AppText>
      </View>
    </View>
  );
}

function ReminderStep({
  title,
  morning,
  evening,
  onMorning,
  onEvening,
  hour,
  minute,
  eveningHour,
  eveningMinute,
}: {
  title: string;
  morning: boolean;
  evening: boolean;
  onMorning: (value: boolean) => void;
  onEvening: (value: boolean) => void;
  hour: number;
  minute: number;
  eveningHour: number;
  eveningMinute: number;
}) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const preview = title.trim() || 'Name the first step';

  return (
    <View>
      <AppText variant="heroSmall" style={styles.stepTitle}>
        A nudge, not a nag.
      </AppText>
      <AppText variant="body" tone="muted" style={styles.stepCopy}>
        One note in the morning to begin. One in the evening, only if the day
        is still open.
      </AppText>

      <View
        style={[
          styles.notification,
          squircle(20),
          { backgroundColor: colors.node, borderColor: colors.border },
        ]}
      >
        <View style={[styles.notificationIcon, { backgroundColor: colors.accentSoft }]}>
          <Icon name="flame" size={17} color={colors.accent} />
        </View>
        <View style={styles.notificationText}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            Next: {preview}
          </AppText>
          <AppText variant="base" tone="faint" numberOfLines={2}>
            25 quiet minutes. That is enough.
          </AppText>
        </View>
        <AppText variant="base" tone="faint">
          now
        </AppText>
      </View>

      <Card style={styles.reminderCard} padded={false}>
        <View style={styles.reminderRow}>
          <View style={styles.reminderText}>
            <AppText variant="bodyStrong">Morning nudge</AppText>
            <AppText variant="base" tone="faint" style={styles.reminderDetail}>
              {formatTimeOfDay(hour, minute)} · a small start
            </AppText>
          </View>
          <SoftSwitch
            value={morning}
            onChange={(value) => {
              haptics.select();
              onMorning(value);
            }}
            label="Morning nudge"
          />
        </View>
        <View
          style={[
            styles.reminderRow,
            { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
          ]}
        >
          <View style={styles.reminderText}>
            <AppText variant="bodyStrong">Evening save</AppText>
            <AppText variant="base" tone="faint" style={styles.reminderDetail}>
              {formatTimeOfDay(eveningHour, eveningMinute)} · only if the goal is open
            </AppText>
          </View>
          <SoftSwitch
            value={evening}
            onChange={(value) => {
              haptics.select();
              onEvening(value);
            }}
            label="Evening reminder"
          />
        </View>
      </Card>

      <AppText variant="base" tone="faint" style={styles.reminderNote}>
        You can change the times or turn these off in Settings.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 6,
    minHeight: 50,
    gap: 12,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    width: 72,
  },
  progressBar: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  skipSpacer: {
    width: 38,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 24,
  },
  step: {
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
  },
  heroTitle: {
    marginTop: 2,
  },
  heroCopy: {
    marginTop: 16,
    maxWidth: 360,
  },
  sampleCard: {
    marginTop: 34,
    padding: 24,
  },
  sampleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playDot: {
    width: 38,
    height: 38,
    ...squircle(19),
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleTitle: {
    marginTop: 22,
    maxWidth: 300,
  },
  sampleUnderline: {
    width: 92,
    height: 3,
    borderRadius: 2,
    marginTop: 12,
    marginBottom: 16,
  },
  quietRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
    paddingHorizontal: 4,
  },
  stepTitle: {
    marginTop: 4,
    maxWidth: 360,
  },
  stepCopy: {
    marginTop: 14,
    maxWidth: 380,
  },
  howCard: {
    marginTop: 30,
    paddingHorizontal: 22,
    paddingVertical: 6,
  },
  howRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 17,
  },
  howIcon: {
    width: 42,
    height: 42,
    ...squircle(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  howText: {
    flex: 1,
  },
  howDetail: {
    marginTop: 2,
  },
  chainCard: {
    marginTop: 14,
    padding: 22,
  },
  chainTitle: {
    marginTop: 14,
  },
  chainSteps: {
    marginTop: 16,
    gap: 11,
  },
  chainStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chainDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    textDecorationLine: 'line-through',
  },
  inputWrap: {
    marginTop: 32,
  },
  suggestLabel: {
    marginTop: 28,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  suggestion: {
    ...squircle(radii.pill),
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 26,
    paddingHorizontal: 2,
  },
  noteText: {
    flex: 1,
  },
  notification: {
    marginTop: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
  },
  notificationIcon: {
    width: 38,
    height: 38,
    ...squircle(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationText: {
    flex: 1,
    gap: 1,
  },
  reminderCard: {
    marginTop: 14,
    paddingHorizontal: 20,
    paddingVertical: 4,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    minHeight: 72,
    paddingVertical: 12,
  },
  reminderText: {
    flex: 1,
  },
  reminderDetail: {
    marginTop: 2,
  },
  reminderNote: {
    marginTop: 14,
    paddingHorizontal: 4,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    maxWidth: 660,
    width: '100%',
    alignSelf: 'center',
  },
  notNow: {
    marginTop: 4,
  },
});
