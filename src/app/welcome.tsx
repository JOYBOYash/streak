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
import { LineInput } from '@/components/LineInput';
import { ListGroup, ListRow } from '@/components/List';
import { PressableScale } from '@/components/PressableScale';
import { ProgressLine } from '@/components/ProgressLine';
import { SoftSwitch } from '@/components/SoftSwitch';
import { formatTimeOfDay } from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import { ensureNotificationPermission } from '@/lib/notifications';
import { useStore } from '@/store';
import type { Settings } from '@/store/types';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { radii } from '@/theme/tokens';

const STEP_COUNT = 3;
const SUGGESTIONS = [
  'Finish homework',
  'Clean my desk',
  'Read a chapter',
  'Reply to messages',
];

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

  const canContinue = step !== 1 || title.trim().length > 0;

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
      'Turn them on anytime in Settings.',
      [{ text: 'Continue', onPress: () => finish() }],
      { cancelable: false },
    );
  }

  const wantsReminders = morning || evening;

  const primaryLabel =
    step === 0
      ? 'Continue'
      : step === 1
        ? 'Next'
        : requesting
          ? 'Asking…'
          : wantsReminders
            ? 'Turn on & begin'
            : 'Begin';

  function onPrimary() {
    if (step < STEP_COUNT - 1) {
      if (!canContinue) return;
      goTo(step + 1);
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
              iconSize={18}
              onPress={() => goTo(step - 1)}
            />
          ) : (
            <AppText variant="eyebrow" tone="faint" style={styles.brand}>
              STREAK
            </AppText>
          )}

          <View style={styles.progressWrap} accessibilityRole="progressbar">
            <View style={[styles.progressTrack, { backgroundColor: colors.tile }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: colors.strong,
                    width: `${((step + 1) / STEP_COUNT) * 100}%`,
                  },
                ]}
              />
            </View>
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
            {step === 0 ? <IntroStep /> : null}
            {step === 1 ? (
              <NameStep title={title} onChange={setTitle} onDone={onPrimary} />
            ) : null}
            {step === 2 ? (
              <ReminderStep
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
          {step === STEP_COUNT - 1 ? (
            <TextButton
              label="Skip reminders"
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

function IntroStep() {
  const { colors } = useTheme();

  return (
    <View>
      <AppText variant="display" style={styles.heroTitle}>
        One thing.{'\n'}Finish more.
      </AppText>

      <Card style={styles.previewCard} depth="hero">
        <View style={styles.previewTop}>
          <AppText variant="eyebrow" tone="faint">
            TODAY
          </AppText>
          <AppText variant="base" tone="faint">
            25 min
          </AppText>
        </View>
        <AppText variant="taskTitle" style={styles.previewTitle}>
          Finish homework
        </AppText>
        <View style={styles.previewMeter}>
          <ProgressLine progress={0.4} height={4} />
        </View>
        <View style={styles.previewSteps}>
          <View style={styles.previewStep}>
            <View style={[styles.previewStepBox, squircle(8), { backgroundColor: colors.strong }]}>
              <AppText variant="baseStrong" tone="onInk">
                1
              </AppText>
            </View>
            <AppText variant="base" tone="muted">
              Start
            </AppText>
          </View>
          <View style={[styles.previewLine, { backgroundColor: colors.borderStrong }]} />
          <View style={styles.previewStep}>
            <View
              style={[
                styles.previewStepBox,
                squircle(8),
                { backgroundColor: colors.tile },
              ]}
            >
              <AppText variant="baseStrong" tone="faint">
                2
              </AppText>
            </View>
            <AppText variant="base" tone="faint">
              Focus
            </AppText>
          </View>
          <View style={[styles.previewLine, { backgroundColor: colors.borderStrong }]} />
          <View style={styles.previewStep}>
            <View
              style={[
                styles.previewStepBox,
                squircle(8),
                { backgroundColor: colors.tile },
              ]}
            >
              <AppText variant="baseStrong" tone="faint">
                3
              </AppText>
            </View>
            <AppText variant="base" tone="faint">
              Done
            </AppText>
          </View>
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
      <AppText variant="displaySmall" style={styles.stepTitle}>
        What&apos;s first?
      </AppText>

      <View style={styles.inputWrap}>
        <LineInput
          variant="title"
          value={title}
          onChangeText={onChange}
          placeholder="One task"
          autoFocus
          returnKeyType="done"
          onSubmitEditing={onDone}
          maxLength={120}
          accessibilityLabel="Your first task"
        />
      </View>

      <View style={styles.suggestions}>
        {SUGGESTIONS.map((suggestion) => {
          const selected = title === suggestion;
          return (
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
                  borderColor: selected ? colors.ink : colors.border,
                  backgroundColor: selected ? colors.ink : colors.node,
                },
              ]}
              pressedStyle={{ opacity: 0.7 }}
              scaleTo={0.98}
            >
              <AppText variant="base" tone={selected ? 'onInk' : 'muted'}>
                {suggestion}
              </AppText>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

function ReminderStep({
  morning,
  evening,
  onMorning,
  onEvening,
  hour,
  minute,
  eveningHour,
  eveningMinute,
}: {
  morning: boolean;
  evening: boolean;
  onMorning: (value: boolean) => void;
  onEvening: (value: boolean) => void;
  hour: number;
  minute: number;
  eveningHour: number;
  eveningMinute: number;
}) {
  const haptics = useHaptics();

  return (
    <View>
      <AppText variant="displaySmall" style={styles.stepTitle}>
        A gentle nudge?
      </AppText>

      <ListGroup style={styles.reminderGroup}>
        <ListRow
          label="Morning"
          value={formatTimeOfDay(hour, minute)}
          right={
            <SoftSwitch
              value={morning}
              onChange={(value) => {
                haptics.select();
                onMorning(value);
              }}
              label="Morning reminder"
            />
          }
        />
        <ListRow
          label="Evening"
          value={formatTimeOfDay(eveningHour, eveningMinute)}
          last
          right={
            <SoftSwitch
              value={evening}
              onChange={(value) => {
                haptics.select();
                onEvening(value);
              }}
              label="Evening reminder"
            />
          }
        />
      </ListGroup>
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
    paddingHorizontal: 18,
    paddingTop: 6,
    minHeight: 54,
    gap: 12,
  },
  brand: {
    minWidth: 44,
  },
  progressWrap: {
    flex: 1,
    maxWidth: 180,
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  skipSpacer: {
    width: 44,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 24,
  },
  step: {
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
  },
  heroTitle: {
    marginTop: 4,
  },
  previewCard: {
    marginTop: 26,
    padding: 20,
  },
  previewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewTitle: {
    marginTop: 8,
  },
  previewMeter: {
    marginTop: 16,
  },
  previewSteps: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
  },
  previewStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  previewStepBox: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewLine: {
    flex: 1,
    height: 1,
    marginHorizontal: 8,
  },
  stepTitle: {
    marginTop: 6,
    maxWidth: 360,
  },
  inputWrap: {
    marginTop: 24,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 20,
  },
  suggestion: {
    ...squircle(radii.input),
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  reminderGroup: {
    marginTop: 24,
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
