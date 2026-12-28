import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedFlame, FLAME_ORANGE } from '@/components/AnimatedFlame';
import { AppText } from '@/components/AppText';
import { Button, IconButton, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { FadeUp } from '@/components/FadeUp';
import { Icon } from '@/components/Icon';
import { Illustration } from '@/components/Illustration';
import { LineInput } from '@/components/LineInput';
import { ListGroup, ListRow } from '@/components/List';
import { PressableScale } from '@/components/PressableScale';
import { SliderField } from '@/components/SliderField';
import { SoftSwitch } from '@/components/SoftSwitch';
import { formatTimeOfDay } from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import { EASE_SMOOTH, useReducedMotion } from '@/lib/motion';
import { ensureNotificationPermission } from '@/lib/notifications';
import {
  DAILY_GOAL_MAX,
  DAILY_GOAL_MIN,
  DAILY_GOAL_STEP,
  DEFAULT_DAILY_GOAL,
} from '@/lib/practice';
import { useKeyboardHeight } from '@/lib/useKeyboardHeight';
import { useStore } from '@/store';
import type { Settings } from '@/store/types';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { useResponsive } from '@/theme/layout';
import { radii } from '@/theme/tokens';

const STEP_COUNT = 4;
const GOAL_PRESETS = [10, 15, 20, 30, 45, 60] as const;
const SUGGESTIONS = [
  'Finish homework',
  'Clean my desk',
  'Read a chapter',
  'Reply to messages',
];

export default function WelcomeScreen() {
  const { actions } = useStore();
  const { colors } = useTheme();
  const { gutter, maxContentWidth } = useResponsive();
  const haptics = useHaptics();
  const reduced = useReducedMotion();
  const keyboardHeight = useKeyboardHeight();

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [goalMinutes, setGoalMinutes] = useState(DEFAULT_DAILY_GOAL);
  const [goalDays, setGoalDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [morning, setMorning] = useState(true);
  const [evening, setEvening] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [progressTrackWidth, setProgressTrackWidth] = useState(0);
  const committed = useRef(false);

  const [progressAnim] = useState(() => new Animated.Value(0));
  const [flameScale] = useState(() => new Animated.Value(0.74));

  useEffect(() => {
    const targetProgress = step / Math.max(1, STEP_COUNT - 1);
    const targetScale = step === 0 ? 0.74 : step === 1 ? 0.92 : step === 2 ? 1.1 : 1.28;

    if (reduced) {
      progressAnim.setValue(targetProgress);
      flameScale.setValue(targetScale);
      return;
    }

    Animated.parallel([
      Animated.timing(progressAnim, {
        toValue: targetProgress,
        duration: 420,
        easing: EASE_SMOOTH,
        useNativeDriver: false,
      }),
      Animated.timing(flameScale, {
        toValue: targetScale,
        duration: 420,
        easing: EASE_SMOOTH,
        // Must match progressAnim's JS driver since both drive the same transform array.
        useNativeDriver: false,
      }),
    ]).start();
  }, [flameScale, progressAnim, reduced, step]);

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
    actions.updateSettings({
      dailyGoalMinutes: goalMinutes,
      goalDays,
      ...patch,
    });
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
      : step === 1 || step === 2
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

  const FLAME_W = 22;
  const FLAME_H = 22;
  const usableTrack = Math.max(0, progressTrackWidth - FLAME_W);
  const flameX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, usableTrack],
  });
  const flameLiftY = flameScale.interpolate({
    inputRange: [0.74, 1.28],
    outputRange: [(1 - 0.74) * (FLAME_H / 2), (1 - 1.28) * (FLAME_H / 2)],
  });
  // Extend filled bar by +3px (half the 6px track height) so its rounded cap
  // centers right underneath the flame's bottom midline at every step.
  const barFillWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [FLAME_W / 2 + 3, usableTrack + FLAME_W / 2 + 3],
  });

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.top, { paddingHorizontal: gutter }]}>
          {step > 0 ? (
            <IconButton
              name="arrowLeft"
              label="Back"
              size={40}
              iconSize={18}
              onPress={() => goTo(step - 1)}
            />
          ) : (
            <AppText variant="eyebrow" tone="strong" style={styles.brand}>
              STREAK
            </AppText>
          )}

          <View
            onLayout={(event) => setProgressTrackWidth(event.nativeEvent.layout.width)}
            style={styles.progressWrap}
            accessibilityRole="progressbar"
          >
            <View style={[styles.progressTrack, { backgroundColor: colors.tile }]}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: FLAME_ORANGE,
                    width: progressTrackWidth > 0 ? barFillWidth : FLAME_W / 2 + 3,
                  },
                ]}
              />
            </View>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.flameTip,
                {
                  transform: [
                    { translateX: progressTrackWidth > 0 ? flameX : 0 },
                    { translateY: flameLiftY },
                    { scale: flameScale },
                  ],
                },
              ]}
            >
              <AnimatedFlame size={FLAME_W} active />
            </Animated.View>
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
          contentContainerStyle={[
            styles.scroll,
            {
              paddingHorizontal: gutter,
              paddingBottom: Platform.OS === 'android' && keyboardHeight > 0 ? keyboardHeight + 28 : 28,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.step, { maxWidth: Math.min(maxContentWidth, 560) }]}>
            <FadeUp key={step}>
              {step === 0 ? <VisualIntroStep /> : null}
              {step === 1 ? (
                <NameStep title={title} onChange={setTitle} onDone={onPrimary} />
              ) : null}
              {step === 2 ? (
                <GoalStep
                  goalMinutes={goalMinutes}
                  goalDays={goalDays}
                  onChangeMinutes={setGoalMinutes}
                  onChangeDays={setGoalDays}
                />
              ) : null}
              {step === 3 ? (
                <ReminderStep
                  title={title}
                  goalMinutes={goalMinutes}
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
          </View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            { paddingHorizontal: gutter, maxWidth: Math.min(maxContentWidth, 560) + gutter * 2 },
          ]}
        >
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

function VisualIntroStep() {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [reveal] = useState(() => new Animated.Value(reduced ? 1 : 0));

  useEffect(() => {
    if (reduced) {
      reveal.setValue(1);
      return;
    }
    Animated.timing(reveal, {
      toValue: 1,
      duration: 520,
      delay: 80,
      easing: EASE_SMOOTH,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [reveal, reduced]);

  const translateY = reveal.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });

  return (
    <View style={styles.introWrap}>
      <View style={styles.introCopy}>
        <AppText variant="hero" style={styles.introTitle}>
          One thing.{'\n'}Finish more.
        </AppText>
        <AppText variant="body" tone="muted" style={styles.introSub}>
          Focus on one task at a time. Snap the next ones into a chain.
        </AppText>
      </View>

      <Animated.View style={{ opacity: reveal, transform: [{ translateY }] }}>
        <Card style={styles.introCard} depth="card">
          <Illustration name="focus-momentum" size={236} />
        </Card>

        <View style={styles.introPills}>
          {[
            { icon: 'task' as const, label: 'One task' },
            { icon: 'chain' as const, label: 'Task chains' },
            { icon: 'flame' as const, label: 'Daily streak' },
          ].map((item) => (
            <View
              key={item.label}
              style={[
                styles.introPill,
                squircle(radii.pill),
                { backgroundColor: colors.node, borderColor: colors.borderStrong },
              ]}
            >
              <Icon name={item.icon} size={13} color={colors.strong} strokeWidth={2} />
              <AppText variant="label" tone="strong">
                {item.label}
              </AppText>
            </View>
          ))}
        </View>
      </Animated.View>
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
      <AppText variant="body" tone="muted" style={styles.stepSub}>
        Pick one task to start with.
      </AppText>

      <View style={styles.inputWrap}>
        <LineInput
          variant="title"
          value={title}
          onChangeText={onChange}
          placeholder="e.g. Finish homework"
          autoFocus
          returnKeyType="done"
          onSubmitEditing={onDone}
          maxLength={120}
          accessibilityLabel="Your first task"
        />
      </View>

      <AppText variant="eyebrow" tone="faint" style={styles.quickLabel}>
        QUICK PICK
      </AppText>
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
                squircle(radii.pill),
                {
                  borderColor: selected ? colors.ink : colors.borderStrong,
                  backgroundColor: selected ? colors.ink : colors.node,
                },
              ]}
              pressedStyle={{ opacity: 0.7 }}
              scaleTo={0.95}
            >
              <AppText variant="baseStrong" tone={selected ? 'onInk' : 'muted'}>
                {suggestion}
              </AppText>
            </PressableScale>
          );
        })}
      </View>

      <View style={styles.bottomArt}>
        <Illustration name="first-step" size={184} />
      </View>
    </View>
  );
}

function GoalStep({
  goalMinutes,
  goalDays,
  onChangeMinutes,
  onChangeDays,
}: {
  goalMinutes: number;
  goalDays: number[];
  onChangeMinutes: (value: number) => void;
  onChangeDays: (days: number[]) => void;
}) {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const weekItems = [
    { day: 1, label: 'M', name: 'Monday' },
    { day: 2, label: 'T', name: 'Tuesday' },
    { day: 3, label: 'W', name: 'Wednesday' },
    { day: 4, label: 'T', name: 'Thursday' },
    { day: 5, label: 'F', name: 'Friday' },
    { day: 6, label: 'S', name: 'Saturday' },
    { day: 0, label: 'S', name: 'Sunday' },
  ];

  function toggleDay(day: number) {
    haptics.select();
    const active = goalDays.includes(day);
    if (active) {
      if (goalDays.length <= 1) return;
      onChangeDays(goalDays.filter((d) => d !== day));
    } else {
      onChangeDays([...goalDays, day].sort((a, b) => a - b));
    }
  }

  return (
    <View>
      <AppText variant="displaySmall" style={styles.stepTitle}>
        Daily goal
      </AppText>
      <AppText variant="body" tone="muted" style={styles.stepSub}>
        Pick your minutes and active days.
      </AppText>

      <Card style={styles.goalHero} depth="hero" inverted>
        <View style={styles.goalTop}>
          <AppText variant="eyebrow" tone="onInk" style={styles.dimOnInk}>
            {goalDays.length === 7 ? 'EVERY DAY' : `${goalDays.length} DAYS / WEEK`}
          </AppText>
          <View style={styles.goalBadge}>
            <Icon name="flame" size={14} color={colors.onInk} strokeWidth={2.2} />
            <AppText variant="label" tone="onInk">
              {goalMinutes} min
            </AppText>
          </View>
        </View>

        <View style={styles.goalWeek}>
          {weekItems.map((item) => {
            const active = goalDays.includes(item.day);
            return (
              <PressableScale
                key={item.day}
                onPress={() => toggleDay(item.day)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${item.name}${active ? ', selected' : ''}`}
                scaleTo={0.9}
                style={[
                  styles.goalDayDot,
                  {
                    backgroundColor: active
                      ? colors.onInk
                      : 'rgba(128, 128, 128, 0.28)',
                  },
                ]}
              >
                <AppText
                  variant="label"
                  tone={active ? 'strong' : 'onInk'}
                  style={!active ? styles.dimOnInk : undefined}
                >
                  {item.label}
                </AppText>
              </PressableScale>
            );
          })}
        </View>

        <View style={styles.goalSliderWrap}>
          <SliderField
            inverted
            label="Focus target"
            value={goalMinutes}
            min={DAILY_GOAL_MIN}
            max={DAILY_GOAL_MAX}
            step={DAILY_GOAL_STEP}
            formatValue={(v) => `${v} min`}
            accessibilityLabel="Daily streak goal minutes"
            onChange={(next) => {
              haptics.select();
              onChangeMinutes(next);
            }}
          />
        </View>
      </Card>

      <AppText variant="eyebrow" tone="faint" style={styles.quickLabel}>
        QUICK PICK
      </AppText>
      <View style={styles.suggestions}>
        {GOAL_PRESETS.map((preset) => {
          const selected = goalMinutes === preset;
          return (
            <PressableScale
              key={preset}
              onPress={() => {
                haptics.select();
                onChangeMinutes(preset);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${preset} minutes per day`}
              style={[
                styles.suggestion,
                squircle(radii.pill),
                {
                  borderColor: selected ? colors.ink : colors.borderStrong,
                  backgroundColor: selected ? colors.ink : colors.node,
                },
              ]}
              pressedStyle={{ opacity: 0.7 }}
              scaleTo={0.95}
            >
              <AppText variant="baseStrong" tone={selected ? 'onInk' : 'muted'}>
                {preset}m
              </AppText>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

function ReminderStep({
  title,
  goalMinutes,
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
  goalMinutes: number;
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
  const preview = title.trim() || 'Finish homework';

  return (
    <View>
      <AppText variant="displaySmall" style={styles.stepTitle}>
        Reminders
      </AppText>
      <AppText variant="body" tone="muted" style={styles.stepSub}>
        Optional. Off anytime.
      </AppText>

      <Card style={styles.notifCard} depth="raised">
        <View style={[styles.notifIcon, { backgroundColor: colors.ink }]}>
          <Icon name="flame" size={16} color={colors.onInk} strokeWidth={2.2} />
        </View>
        <View style={styles.notifText}>
          <AppText variant="cardTitle" numberOfLines={1}>
            Next: {preview}
          </AppText>
          <AppText variant="base" tone="faint" numberOfLines={1}>
            {goalMinutes} min goal ready.
          </AppText>
        </View>
        <AppText variant="label" tone="faint">
          now
        </AppText>
      </Card>

      <ListGroup style={styles.reminderGroup}>
        <ListRow
          icon="sun"
          label="Morning reminder"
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
          icon="moon"
          label="Evening reminder"
          detail="Only if goal is open"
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

      <View style={styles.bottomArt}>
        <Illustration name="reminders-bell" size={190} />
      </View>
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
    paddingTop: 8,
    minHeight: 56,
    gap: 12,
  },
  brand: {
    minWidth: 44,
  },
  progressWrap: {
    flex: 1,
    maxWidth: 196,
    height: 40,
    justifyContent: 'flex-end',
    paddingBottom: 4,
    position: 'relative',
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  flameTip: {
    position: 'absolute',
    left: 0,
    // Track sits at bottom: 4 with height: 6 -> midline is bottom: 7.
    bottom: 7,
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  bottomArt: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  skipSpacer: {
    width: 44,
  },
  scroll: {
    paddingTop: 18,
    paddingBottom: 24,
  },
  step: {
    width: '100%',
    alignSelf: 'center',
  },
  introWrap: {
    paddingTop: 12,
    gap: 24,
  },
  introCopy: {
    gap: 10,
  },
  introTitle: {
    letterSpacing: -1,
  },
  introSub: {
    maxWidth: 320,
    lineHeight: 24,
  },
  introCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  introPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  introPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  dimOnInk: {
    opacity: 0.72,
  },
  stepTitle: {
    marginTop: 6,
  },
  stepSub: {
    marginTop: 4,
  },
  inputWrap: {
    marginTop: 24,
  },
  quickLabel: {
    marginTop: 22,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestion: {
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  goalHero: {
    marginTop: 22,
    padding: 20,
    gap: 18,
  },
  goalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  goalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(128, 128, 128, 0.24)',
  },
  goalWeek: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  goalDayDot: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalSliderWrap: {
    marginTop: 2,
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 22,
    padding: 14,
  },
  notifIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifText: {
    flex: 1,
    gap: 1,
  },
  reminderGroup: {
    marginTop: 16,
  },
  footer: {
    paddingTop: 12,
    paddingBottom: 18,
    width: '100%',
    alignSelf: 'center',
  },
  notNow: {
    marginTop: 6,
  },
});
