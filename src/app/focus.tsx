import { router } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { BreathPacer } from '@/components/BreathPacer';
import { Button, IconButton, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { FadeUp } from '@/components/FadeUp';
import { HeroMotif } from '@/components/HeroMotif';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { ProgressLine } from '@/components/ProgressLine';
import { Segmented } from '@/components/Segmented';
import { TimerTag } from '@/components/TimerTag';
import { formatTimer, plural } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import { levelFor } from '@/lib/levels';
import {
  SESSION_CAPTIONS,
  SESSION_LENGTHS,
  SETUP_CHECKS,
} from '@/lib/practice';
import {
  activeChain as selectActiveChain,
  chainTasksDone,
  focusTask as selectFocusTask,
  nextChainTask,
  practiceStreak,
  todayGoal,
  totalFocusSeconds,
} from '@/lib/selectors';
import { useStore } from '@/store';
import type { SessionLength } from '@/store/types';
import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';

type Phase = 'prepare' | 'session' | 'review';
type RunState = 'running' | 'paused';

type FocusTarget = {
  kind: 'chain' | 'quick';
  title: string;
  taskId: string | null;
  chainId: string | null;
  chainTaskId: string | null;
  chainTitle: string | null;
  stepIndex: number;
  stepCount: number;
  stepsDone: number;
  deadline: number | null;
  chainDeadline: number | null;
  minutes: SessionLength | null;
};

type Celebration = 'step' | 'chain' | 'quick' | 'partial';

type Outcome = {
  seconds: number;
  completed: boolean;
  kind: 'chain' | 'quick';
  title: string;
  taskId: string | null;
  chainId: string | null;
  chainTaskId: string | null;
  chainTitle: string | null;
  chainDone: boolean;
  chainStepsDone: number;
  chainStepCount: number;
  nextTitle: string | null;
  nextDeadline: number | null;
  nextMinutes: SessionLength | null;
  celebration: Celebration;
};

const GATE_SECONDS = 15 * 60;
const BREAK_SECONDS = 5 * 60;

function formatSessionSeconds(seconds: number) {
  const safe = Math.max(1, Math.round(seconds));
  if (safe < 60) return `${safe} sec`;
  const minutes = Math.round(safe / 60);
  return minutes === 1 ? '1 min' : `${minutes} min`;
}

export default function FocusScreen() {
  const { state, actions } = useStore();
  const { colors, scheme } = useTheme();
  const haptics = useHaptics();

  const chain = selectActiveChain(state);
  const chainStep = chain ? nextChainTask(chain) : null;
  const quick = selectFocusTask(state);

  const target: FocusTarget | null =
    chain && chainStep
      ? {
          kind: 'chain',
          title: chainStep.title,
          taskId: null,
          chainId: chain.id,
          chainTaskId: chainStep.id,
          chainTitle: chain.title,
          stepIndex: chain.tasks.findIndex((task) => task.id === chainStep.id),
          stepCount: chain.tasks.length,
          stepsDone: chainTasksDone(chain),
          deadline: chainStep.deadline,
          chainDeadline: chain.deadline,
          minutes: chainStep.minutes,
        }
      : quick
        ? {
            kind: 'quick',
            title: quick.title,
            taskId: quick.id,
            chainId: null,
            chainTaskId: null,
            chainTitle: null,
            stepIndex: 0,
            stepCount: quick.steps.length,
            stepsDone: quick.steps.filter((step) => step.done).length,
            deadline: null,
            chainDeadline: null,
            minutes: null,
          }
        : null;

  const [phase, setPhase] = useState<Phase>('prepare');
  const [duration, setDuration] = useState<SessionLength>(
    () => chainStep?.minutes ?? state.settings.lastDuration,
  );
  const [bonusMinutes, setBonusMinutes] = useState(0);
  const [checks, setChecks] = useState<boolean[]>(() => SETUP_CHECKS.map(() => false));

  const [elapsed, setElapsed] = useState(0);
  const [runState, setRunState] = useState<RunState>('running');
  const [gateOpen, setGateOpen] = useState(false);
  const [breakOpen, setBreakOpen] = useState(false);
  const [breakRemaining, setBreakRemaining] = useState(BREAK_SECONDS);
  const [endOpen, setEndOpen] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const baseElapsed = useRef(0);
  const runStartedAt = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const finishedRef = useRef(false);
  const gateShownRef = useRef(false);
  const sessionStartedAt = useRef(0);
  const breakEndsAt = useRef(0);
  const breakDone = useRef(false);
  const timeUpNotifiedRef = useRef(false);
  const sessionTarget = useRef<FocusTarget | null>(null);

  const totalMinutes = duration + bonusMinutes;
  const plannedSeconds = totalMinutes * 60;
  const remaining = Math.max(0, plannedSeconds - elapsed);
  const timeUp = phase === 'session' && elapsed >= plannedSeconds;
  const goal = todayGoal(state.sessions, state.settings.dailyGoalMinutes);
  const streak = practiceStreak(state.sessions, state.settings.dailyGoalMinutes);
  const level = levelFor(totalFocusSeconds(state.sessions));

  const finishSession = useCallback(
    (didComplete: boolean) => {
      if (finishedRef.current) return;
      const current = sessionTarget.current;
      if (!current) return;
      finishedRef.current = true;

      const seconds = Math.max(1, Math.round(elapsedRef.current));
      actions.addSession({
        taskId: current.taskId,
        taskTitle: current.title,
        chainId: current.chainId,
        chainTaskId: current.chainTaskId,
        startedAt:
          sessionStartedAt.current > 0 ? sessionStartedAt.current : Date.now() - seconds * 1000,
        endedAt: Date.now(),
        seconds,
        plannedMinutes: totalMinutes,
        completed: didComplete,
        note: '',
      });

      if (current.kind === 'chain' && current.chainId && current.chainTaskId) {
        const chainNow = state.chains.find((item) => item.id === current.chainId) ?? null;
        const wasLast = chainNow
          ? chainNow.tasks.every((task) => task.done || task.id === current.chainTaskId)
          : false;
        const next = chainNow
          ? chainNow.tasks.find((task) => !task.done && task.id !== current.chainTaskId) ?? null
          : null;
        const stepsDone = chainNow
          ? chainNow.tasks.filter((task) => task.done).length + (didComplete ? 1 : 0)
          : current.stepsDone;

        if (didComplete) {
          actions.completeChainStep(current.chainId, current.chainTaskId);
        }

        setOutcome({
          seconds,
          completed: didComplete,
          kind: 'chain',
          title: current.title,
          taskId: null,
          chainId: current.chainId,
          chainTaskId: current.chainTaskId,
          chainTitle: current.chainTitle,
          chainDone: didComplete && wasLast,
          chainStepsDone: stepsDone,
          chainStepCount: chainNow?.tasks.length ?? current.stepCount,
          nextTitle: next?.title ?? null,
          nextDeadline: next?.deadline ?? null,
          nextMinutes: next?.minutes ?? null,
          celebration: didComplete ? (wasLast ? 'chain' : 'step') : 'partial',
        });
      } else {
        if (didComplete && current.taskId) {
          const quickNowTask = state.tasks.find((task) => task.id === current.taskId);
          if (quickNowTask && !quickNowTask.done) {
            actions.toggleTaskDone(current.taskId);
          }
        }

        setOutcome({
          seconds,
          completed: didComplete,
          kind: 'quick',
          title: current.title,
          taskId: current.taskId,
          chainId: null,
          chainTaskId: null,
          chainTitle: null,
          chainDone: false,
          chainStepsDone: 0,
          chainStepCount: 0,
          nextTitle: null,
          nextDeadline: null,
          nextMinutes: null,
          celebration: didComplete ? 'quick' : 'partial',
        });
      }

      setGateOpen(false);
      setBreakOpen(false);
      setEndOpen(false);
      setRunState('paused');
      setPhase('review');

      if (didComplete) {
        haptics.success();
      } else {
        haptics.soft();
      }
    },
    [actions, haptics, state.chains, state.tasks, totalMinutes],
  );

  useEffect(() => {
    if (phase !== 'session' || runState !== 'running') return;

    const timer = setInterval(() => {
      if (runStartedAt.current === null) return;
      const next = baseElapsed.current + (Date.now() - runStartedAt.current) / 1000;

      if (next >= plannedSeconds) {
        baseElapsed.current = plannedSeconds;
        elapsedRef.current = plannedSeconds;
        runStartedAt.current = null;
        setElapsed(plannedSeconds);
        setRunState('paused');
        if (!timeUpNotifiedRef.current) {
          timeUpNotifiedRef.current = true;
          haptics.soft();
        }
        return;
      }

      if (!gateShownRef.current && next >= GATE_SECONDS && plannedSeconds > GATE_SECONDS) {
        gateShownRef.current = true;
        baseElapsed.current = next;
        elapsedRef.current = next;
        runStartedAt.current = null;
        setElapsed(next);
        setRunState('paused');
        setGateOpen(true);
        haptics.soft();
        return;
      }

      elapsedRef.current = next;
      setElapsed(next);
    }, 300);

    return () => clearInterval(timer);
  }, [haptics, phase, plannedSeconds, runState]);

  useEffect(() => {
    if (phase !== 'session' || !state.settings.keepAwake) return;
    activateKeepAwakeAsync('streak-session').catch(() => {});
    return () => {
      deactivateKeepAwake('streak-session').catch(() => {});
    };
  }, [phase, state.settings.keepAwake]);

  useEffect(() => {
    if (!breakOpen) return;

    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((breakEndsAt.current - Date.now()) / 1000));
      setBreakRemaining(left);
      if (left === 0 && !breakDone.current) {
        breakDone.current = true;
        haptics.soft();
      }
    }, 300);

    return () => clearInterval(timer);
  }, [breakOpen, haptics]);

  useEffect(() => {
    if (phase !== 'session') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setEndOpen(true);
      return true;
    });
    return () => subscription.remove();
  }, [phase]);

  function beginSession() {
    if (!target) return;
    sessionTarget.current = target;
    actions.updateSettings({ lastDuration: duration });
    baseElapsed.current = 0;
    elapsedRef.current = 0;
    runStartedAt.current = Date.now();
    sessionStartedAt.current = Date.now();
    finishedRef.current = false;
    gateShownRef.current = false;
    breakDone.current = false;
    timeUpNotifiedRef.current = false;
    setBonusMinutes(0);
    setElapsed(0);
    setGateOpen(false);
    setBreakOpen(false);
    setBreakRemaining(BREAK_SECONDS);
    setRunState('running');
    setOutcome(null);
    setPhase('session');
    haptics.soft();
  }

  function addTime(minutes: number) {
    const wasTimeUp = elapsedRef.current >= plannedSeconds - 0.01;
    const nextPlannedSeconds = plannedSeconds + minutes * 60;
    if (
      elapsedRef.current >= GATE_SECONDS ||
      (wasTimeUp && nextPlannedSeconds > GATE_SECONDS)
    ) {
      gateShownRef.current = true;
    }
    setBonusMinutes((current) => current + minutes);
    if (wasTimeUp) {
      timeUpNotifiedRef.current = false;
      runStartedAt.current = Date.now();
      setRunState('running');
    }
    haptics.light();
  }

  function togglePause() {
    if (elapsedRef.current >= plannedSeconds) return;
    if (runState === 'running') {
      if (runStartedAt.current !== null) {
        const next = Math.min(
          plannedSeconds,
          baseElapsed.current + (Date.now() - runStartedAt.current) / 1000,
        );
        baseElapsed.current = next;
        elapsedRef.current = next;
        setElapsed(next);
      }
      runStartedAt.current = null;
      setRunState('paused');
    } else {
      runStartedAt.current = Date.now();
      setRunState('running');
    }
    haptics.select();
  }

  function stayThroughGate() {
    setGateOpen(false);
    runStartedAt.current = Date.now();
    setRunState('running');
    haptics.select();
  }

  function startBreak() {
    setGateOpen(false);
    breakEndsAt.current = Date.now() + BREAK_SECONDS * 1000;
    breakDone.current = false;
    setBreakRemaining(BREAK_SECONDS);
    setBreakOpen(true);
    haptics.soft();
  }

  function returnFromBreak() {
    setBreakOpen(false);
    runStartedAt.current = Date.now();
    setRunState('running');
    haptics.select();
  }

  function confirmEnd() {
    setEndOpen(false);
    if (elapsedRef.current < 60) {
      router.back();
      return;
    }
    finishSession(false);
  }

  function resetForPrepare() {
    finishedRef.current = false;
    gateShownRef.current = false;
    breakDone.current = false;
    timeUpNotifiedRef.current = false;
    baseElapsed.current = 0;
    elapsedRef.current = 0;
    runStartedAt.current = null;
    setDuration(target?.minutes ?? state.settings.lastDuration);
    setBonusMinutes(0);
    setElapsed(0);
    setChecks(SETUP_CHECKS.map(() => false));
    setRunState('running');
    setGateOpen(false);
    setBreakOpen(false);
    setEndOpen(false);
    setOutcome(null);
    setPhase('prepare');
  }

  function closeReview() {
    router.back();
  }

  const quickNow = target?.kind === 'quick' ? state.tasks.find((task) => task.id === target.taskId) : null;
  const nextQuickStep = quickNow?.steps.find((step) => !step.done) ?? null;

  function renderMissing() {
    return (
      <View style={styles.missing}>
        <AppText variant="base" tone="faint">
          Focus
        </AppText>
        <AppText variant="pageTitle" style={styles.missingTitle}>
          Nothing in focus.
        </AppText>
        <AppText variant="base" tone="muted" style={styles.missingCopy}>
          Choose one thing from Today first.
        </AppText>
        <Button
          label="Back to Today"
          onPress={() => router.back()}
          style={styles.missingButton}
        />
      </View>
    );
  }

  function renderPrepare() {
    if (!target) return null;

    const checksDone = checks.filter(Boolean).length;

    return (
      <>
        <View style={styles.topBar}>
          <IconButton name="close" onPress={() => router.back()} label="Close focus" />
          <AppText variant="base" tone="muted">
            Focus
          </AppText>
          <View style={styles.topSpacer} />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.prepareScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>
            <Card style={styles.prepareCard} depth="hero" decor={<HeroMotif />}>
              <View style={styles.prepareTop}>
                <AppText variant="eyebrow" tone="accent">
                  {target.kind === 'chain'
                    ? `STEP ${target.stepIndex + 1} OF ${target.stepCount}`
                    : 'ONE THING'}
                </AppText>
                <TimerTag
                  minutes={duration}
                  tone={target.minutes && target.minutes === duration ? 'assigned' : 'quiet'}
                />
              </View>
              <AppText variant="taskTitle" style={styles.prepareTitle}>
                {target.title}
              </AppText>
              {target.chainTitle ? (
                <AppText variant="base" tone="dim" numberOfLines={1} style={styles.prepareChain}>
                  {target.chainTitle}
                </AppText>
              ) : null}
              <DeadlineLabel
                deadline={target.deadline ?? target.chainDeadline}
                prefix={target.deadline ? 'Step due' : 'Chain due'}
                style={styles.prepareDeadline}
              />

              {target.kind === 'chain' ? (
                <View style={styles.prepareMeterBlock}>
                  <ProgressLine
                    progress={target.stepCount === 0 ? 0 : target.stepsDone / target.stepCount}
                    height={4}
                  />
                  <View style={styles.prepareMeterRow}>
                    <AppText variant="base" tone="faint">
                      {target.stepsDone} of {target.stepCount} steps done
                    </AppText>
                    <AppText variant="base" tone="faint">
                      {Math.round(
                        (target.stepsDone / Math.max(1, target.stepCount)) * 100,
                      )}
                      %
                    </AppText>
                  </View>
                </View>
              ) : null}
            </Card>

            <Card style={styles.sectionCard}>
              <AppText variant="eyebrow" tone="faint">
                SESSION LENGTH
              </AppText>
              <View style={styles.segment}>
                <Segmented
                  label="Session length"
                  options={SESSION_LENGTHS.map((value) => ({
                    value,
                    label: `${value} min`,
                  }))}
                  value={duration}
                  onChange={(value) => {
                    haptics.select();
                    setDuration(value);
                  }}
                />
              </View>
              <AppText variant="base" tone="faint" style={styles.sectionCopy}>
                {SESSION_CAPTIONS[duration]}
              </AppText>
              {target.minutes ? (
                <View style={styles.assignedRow}>
                  <Icon name="timer" size={13} color={colors.accent} />
                  <AppText variant="base" tone="faint" style={styles.assignedText}>
                    {target.minutes === duration
                      ? `This step's saved timer is ${target.minutes} min.`
                      : `This step is saved at ${target.minutes} min. Starting at ${duration} today.`}
                  </AppText>
                </View>
              ) : null}
            </Card>

            <Card padded={false} style={styles.checkCard}>
              <View style={styles.checkHead}>
                <View style={styles.checkHeadText}>
                  <AppText variant="eyebrow" tone="faint">
                    CLEAR THE PATH
                  </AppText>
                  <AppText variant="base" tone="faint" style={styles.checkHeadCopy}>
                    Optional. A quiet start helps.
                  </AppText>
                </View>
                <AppText variant="base" tone="faint">
                  {checksDone} of {SETUP_CHECKS.length}
                </AppText>
              </View>
              {SETUP_CHECKS.map((check, index) => {
                const checked = checks[index];
                return (
                  <PressableScale
                    key={check}
                    onPress={() => {
                      setChecks((current) =>
                        current.map((value, itemIndex) =>
                          itemIndex === index ? !value : value,
                        ),
                      );
                      haptics.light();
                    }}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked }}
                    accessibilityLabel={check}
                    style={[
                      styles.checkRow,
                      index > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.border,
                      },
                    ]}
                    pressedStyle={styles.pressed}
                  >
                    <View
                      style={[
                        styles.checkCircle,
                        {
                          borderColor: checked ? colors.accent : colors.borderStrong,
                          backgroundColor: checked ? colors.accent : 'transparent',
                        },
                      ]}
                    >
                      {checked ? (
                        <Icon name="check" size={11} color={colors.onAccent} strokeWidth={2} />
                      ) : null}
                    </View>
                    <AppText variant="base" tone={checked ? 'faint' : 'text'}>
                      {check}
                    </AppText>
                  </PressableScale>
                );
              })}
            </Card>

            <View style={styles.breath}>
              <BreathPacer size={44} />
              <View style={styles.breathText}>
                <AppText variant="base" tone="muted">
                  One slow breath.
                </AppText>
                <AppText variant="base" tone="faint">
                  Then begin.
                </AppText>
              </View>
            </View>
          </View>
        </ScrollView>

        <View style={[styles.prepareFooter, { borderTopColor: colors.border }]}>
          <View style={styles.inner}>
            <Button label="Begin" onPress={beginSession} right={`${duration} min`} />
          </View>
        </View>
      </>
    );
  }

  function renderSession() {
    if (!target) return null;

    const stageLabel = timeUp
      ? "TIME'S UP"
      : runState === 'paused'
        ? 'PAUSED'
        : target.kind === 'chain'
          ? `STEP ${target.stepIndex + 1} OF ${target.stepCount}`
          : 'ONE THING IN VIEW';

    const sessionStatus = timeUp
      ? 'Add a little time, or mark it done.'
      : runState === 'paused'
        ? 'Paused'
        : bonusMinutes > 0
          ? `${totalMinutes} min planned · ${bonusMinutes} added`
          : elapsed >= GATE_SECONDS
            ? 'Past the gate'
            : `${duration} min planned`;

    return (
      <>
        <View style={styles.sessionTop}>
          <AppText variant="base" tone="faint" numberOfLines={1} style={styles.sessionChain}>
            {target.chainTitle ?? 'One thing'}
          </AppText>
          {target.kind === 'chain' ? (
            <AppText variant="base" tone="faint">
              Step {target.stepIndex + 1} of {target.stepCount}
            </AppText>
          ) : null}
        </View>

        <AppText variant="pageTitle" numberOfLines={2} style={styles.sessionTitle}>
          {target.title}
        </AppText>

        <View style={styles.sessionBody}>
          <Card
            style={[styles.timerCard, timeUp && { borderColor: colors.accent }]}
            depth="hero"
            decor={<HeroMotif muted={!timeUp} />}
          >
            <View style={styles.timerTop}>
              <AppText variant="eyebrow" tone={timeUp ? 'accent' : 'faint'}>
                {stageLabel}
              </AppText>
              <TimerTag minutes={totalMinutes} tone={timeUp ? 'assigned' : 'quiet'} />
            </View>

            <View style={styles.timerCenter}>
              <AppText
                variant="timer"
                style={[styles.timerValue, timeUp && { color: colors.accent }]}
              >
                {formatTimer(remaining)}
              </AppText>
              <View style={styles.sessionProgress}>
                <ProgressLine
                  progress={plannedSeconds === 0 ? 0 : elapsed / plannedSeconds}
                  height={4}
                  tone={timeUp ? 'success' : 'accent'}
                />
              </View>
              <AppText
                variant="base"
                tone={timeUp ? 'accent' : 'faint'}
                style={styles.sessionNote}
              >
                {sessionStatus}
              </AppText>
            </View>

            <View style={styles.extendRow}>
              <PressableScale
                onPress={() => addTime(5)}
                accessibilityRole="button"
                accessibilityLabel="Add 5 minutes"
                style={[
                  styles.extendPill,
                  timeUp
                    ? { backgroundColor: colors.accent, borderColor: colors.accent }
                    : { backgroundColor: colors.accentSoft, borderColor: colors.border },
                ]}
                pressedStyle={styles.pressed}
                scaleTo={0.95}
              >
                <AppText variant="baseStrong" tone={timeUp ? 'onAccent' : 'accent'}>
                  +5 min
                </AppText>
              </PressableScale>
              <PressableScale
                onPress={() => addTime(15)}
                accessibilityRole="button"
                accessibilityLabel="Add 15 minutes"
                style={[
                  styles.extendPill,
                  timeUp
                    ? { backgroundColor: colors.accent, borderColor: colors.accent }
                    : { backgroundColor: colors.accentSoft, borderColor: colors.border },
                ]}
                pressedStyle={styles.pressed}
                scaleTo={0.95}
              >
                <AppText variant="baseStrong" tone={timeUp ? 'onAccent' : 'accent'}>
                  +15 min
                </AppText>
              </PressableScale>
            </View>
          </Card>

          {!timeUp && target.kind === 'quick' && nextQuickStep ? (
            <PressableScale
              onPress={() => {
                if (!quickNow) return;
                actions.toggleStep(quickNow.id, nextQuickStep.id);
                haptics.light();
              }}
              accessibilityRole="button"
              accessibilityLabel={`Mark step done: ${nextQuickStep.title}`}
              style={styles.nextStep}
              pressedStyle={styles.pressed}
            >
              <View style={[styles.nextCircle, { borderColor: colors.accent }]} />
              <View style={styles.nextText}>
                <AppText variant="base" tone="faint">
                  Next step
                </AppText>
                <AppText variant="base" tone="muted" numberOfLines={2}>
                  {nextQuickStep.title}
                </AppText>
              </View>
            </PressableScale>
          ) : null}
        </View>

        {timeUp ? (
          <View style={styles.timeUpControls}>
            <AppText variant="base" tone="muted" style={styles.timeUpCopy}>
              {target.kind === 'chain'
                ? 'Mark this step done and move on.'
                : 'Mark this thing done.'}
            </AppText>
            <Button label="Done" onPress={() => finishSession(true)} />
            <TextButton
              label="End without completing"
              tone="muted"
              onPress={() => finishSession(false)}
              style={styles.timeUpSecondary}
            />
          </View>
        ) : (
          <View style={styles.controls}>
            <PressableScale
              onPress={togglePause}
              accessibilityRole="button"
              accessibilityLabel={runState === 'running' ? 'Pause session' : 'Resume session'}
              style={[
                styles.pauseButton,
                { backgroundColor: colors.node, borderColor: colors.borderStrong },
                depthStyle(scheme, 'button'),
              ]}
              pressedStyle={styles.pressed}
              scaleTo={0.94}
            >
              <Icon
                name={runState === 'running' ? 'pause' : 'play'}
                size={24}
                color={colors.strong}
              />
            </PressableScale>
            <View style={styles.controlLinks}>
              <TextButton label="Done early" onPress={() => finishSession(true)} />
              <View style={[styles.controlDot, { backgroundColor: colors.borderStrong }]} />
              <TextButton label="End session" tone="muted" onPress={() => setEndOpen(true)} />
            </View>
          </View>
        )}
      </>
    );
  }

  function renderGate() {
    return (
      <View style={styles.takeover}>
        <View style={styles.takeoverTop}>
          <AppText variant="base" tone="accent">
            Halfway
          </AppText>
        </View>
        <View style={styles.takeoverBody}>
          <AppText variant="pageTitle">
            Stay a little{'\n'}longer.
          </AppText>
          <AppText variant="body" tone="muted" style={styles.takeoverCopy}>
            The first stretch is the steepest. It eases from here.
          </AppText>
          <View style={styles.pacer}>
            <BreathPacer size={54} />
          </View>
        </View>
        <View style={styles.takeoverBottom}>
          <Button label="Keep going" onPress={stayThroughGate} />
          <Button
            label="Take 5 minutes"
            variant="secondary"
            onPress={startBreak}
            style={styles.release}
          />
          <AppText variant="base" tone="faint" style={styles.takeoverNote}>
            Your minutes are held.
          </AppText>
        </View>
      </View>
    );
  }

  function renderBreak() {
    return (
      <View style={styles.takeover}>
        <View style={styles.takeoverTop}>
          <AppText variant="base" tone="accent">
            Break
          </AppText>
        </View>
        <View style={styles.takeoverBody}>
          <AppText variant="timer">{formatTimer(breakRemaining)}</AppText>
          <AppText variant="body" tone="muted" style={styles.takeoverCopy}>
            {breakRemaining === 0
              ? 'The break is done. Return when ready.'
              : 'Look away. Let your eyes soften.'}
          </AppText>
          <View style={styles.pacer}>
            <BreathPacer size={54} />
          </View>
        </View>
        <View style={styles.takeoverBottom}>
          <Button label="Return to focus" onPress={returnFromBreak} />
          <AppText variant="base" tone="faint" style={styles.takeoverNote}>
            Five minutes. No work.
          </AppText>
        </View>
      </View>
    );
  }

  function renderReview() {
    if (!outcome) return null;

    const isCelebration =
      outcome.celebration === 'step' ||
      outcome.celebration === 'chain' ||
      outcome.celebration === 'quick';

    const label =
      outcome.celebration === 'chain'
        ? 'Chain complete'
        : outcome.celebration === 'step'
          ? 'Step done'
          : outcome.celebration === 'quick'
            ? 'Thing done'
            : 'Session ended';

    const tone =
      outcome.celebration === 'chain'
        ? 'success'
        : outcome.celebration === 'partial'
          ? 'faint'
          : 'accent';

    const title =
      outcome.celebration === 'step' || outcome.celebration === 'quick'
        ? outcome.title
        : outcome.celebration === 'chain'
          ? outcome.chainTitle ?? outcome.title
          : 'Minutes kept.';

    const copy =
      outcome.celebration === 'step'
        ? 'One step closer. The chain is still open.'
        : outcome.celebration === 'chain'
          ? `${outcome.chainStepCount} ${plural(outcome.chainStepCount, 'step')} cleared. The chain is done.`
          : outcome.celebration === 'quick'
            ? `That is ${formatSessionSeconds(outcome.seconds)} focused. It is off your mind.`
            : outcome.kind === 'chain'
              ? 'The step stays open. Finish it when you are ready.'
              : 'Every minute counts.';

    const progress =
      outcome.chainStepCount === 0 ? 0 : outcome.chainStepsDone / outcome.chainStepCount;

    return (
      <>
        <View style={styles.topBar}>
          <View style={styles.topSpacer} />
          <AppText variant="base" tone="muted">
            Session
          </AppText>
          <IconButton name="close" onPress={closeReview} label="Finish session" />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.reviewScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>
            <FadeUp>
              {isCelebration ? (
                <View style={[styles.celebrateBadge, { backgroundColor: colors.accentSoft }]}>
                  <Icon
                    name={outcome.celebration === 'chain' ? 'flame' : 'check'}
                    size={26}
                    color={outcome.celebration === 'chain' ? colors.accent : colors.success}
                    strokeWidth={outcome.celebration === 'chain' ? 1.6 : 2}
                  />
                </View>
              ) : null}
              <AppText variant="base" tone={tone} style={styles.reviewLabel}>
                {label}
              </AppText>
              <AppText variant="pageTitle" style={styles.reviewTitle}>
                {title}
              </AppText>
              <AppText variant="body" tone="muted" style={styles.reviewCopy}>
                {copy}
              </AppText>

              {outcome.celebration === 'step' ? (
                <Card style={styles.reviewCard}>
                  <View style={styles.reviewCardHead}>
                    <AppText
                      variant="base"
                      tone="faint"
                      numberOfLines={1}
                      style={styles.reviewChain}
                    >
                      {outcome.chainTitle}
                    </AppText>
                    <AppText variant="base" tone="faint">
                      {outcome.chainStepsDone} of {outcome.chainStepCount}
                    </AppText>
                  </View>
                  <View style={styles.reviewMeter}>
                    <ProgressLine progress={progress} height={3} />
                  </View>

                  {outcome.nextTitle ? (
                    <View style={[styles.nextCard, { borderTopColor: colors.border }]}>
                      <AppText variant="base" tone="faint">
                        Next step
                      </AppText>
                      <AppText variant="cardTitle" style={styles.nextTitle}>
                        {outcome.nextTitle}
                      </AppText>
                      {outcome.nextDeadline || outcome.nextMinutes ? (
                        <View style={styles.nextMeta}>
                          <DeadlineLabel deadline={outcome.nextDeadline} prefix="Due" />
                          <TimerTag minutes={outcome.nextMinutes} tone="assigned" />
                        </View>
                      ) : null}
                    </View>
                  ) : null}
                </Card>
              ) : null}

              <Card style={styles.reviewFoot}>
                <View style={styles.reviewFootRow}>
                  <View style={styles.streakRow}>
                    <Icon name="flame" size={15} color={colors.accent} />
                    <AppText variant="baseStrong">{streak}</AppText>
                    <AppText variant="base" tone="faint">
                      day streak
                    </AppText>
                  </View>
                  <AppText variant="base" tone={goal.met ? 'success' : 'faint'}>
                    {goal.met ? 'Goal met' : `${goal.minutes} of ${goal.goalMinutes} min`}
                  </AppText>
                </View>
                <View style={styles.reviewMeter}>
                  <ProgressLine
                    progress={goal.progress}
                    height={2}
                    tone={goal.met ? 'success' : 'accent'}
                  />
                </View>
                <AppText variant="base" tone="faint" style={styles.levelLine}>
                  Level {level.number}, {level.name}.{' '}
                  {level.nextName
                    ? `${level.remainingMinutes} min to ${level.nextName}.`
                    : 'Top level.'}
                </AppText>
              </Card>
            </FadeUp>

            {outcome.celebration === 'step' && outcome.nextTitle ? (
              <Button
                label="Next step"
                onPress={resetForPrepare}
                right={`${outcome.nextMinutes ?? duration} min`}
                style={styles.reviewPrimary}
              />
            ) : (
              <Button label="Done" onPress={closeReview} style={styles.reviewPrimary} />
            )}

            {outcome.celebration === 'step' ? (
              <TextButton
                label="Done for now"
                tone="muted"
                onPress={closeReview}
                style={styles.reviewSecondary}
              />
            ) : null}
          </View>
        </ScrollView>
      </>
    );
  }

  const viewKey =
    phase === 'review' && outcome
      ? 'review'
      : !target
        ? 'missing'
        : phase === 'prepare'
          ? 'prepare'
          : gateOpen
            ? 'gate'
            : breakOpen
              ? 'break'
              : 'session';

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.bg }]}
      edges={['top', 'left', 'right', 'bottom']}
    >
      <FadeUp key={viewKey} style={styles.flex} distance={6}>
        {phase === 'review' && outcome
          ? renderReview()
          : !target
            ? renderMissing()
            : phase === 'prepare'
              ? renderPrepare()
              : gateOpen
                ? renderGate()
                : breakOpen
                  ? renderBreak()
                  : renderSession()}
      </FadeUp>

      <ConfirmSheet
        visible={endOpen}
        title="End here?"
        message="The minutes you have kept will still count."
        primaryLabel="End session"
        primaryStyle="danger"
        secondaryLabel="Keep going"
        onPrimary={confirmEnd}
        onSecondary={() => setEndOpen(false)}
        onClose={() => setEndOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 4,
    minHeight: 48,
  },
  topSpacer: {
    width: 40,
  },
  inner: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  prepareScroll: {
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 28,
  },
  prepareFooter: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  prepareCard: {
    marginTop: 16,
    padding: 22,
  },
  prepareTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 20,
  },
  prepareTitle: {
    marginTop: 12,
  },
  prepareChain: {
    marginTop: 6,
  },
  prepareDeadline: {
    marginTop: 10,
  },
  prepareMeterBlock: {
    marginTop: 20,
  },
  prepareMeterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  sectionCard: {
    marginTop: 14,
    padding: 20,
  },
  segment: {
    marginTop: 12,
  },
  sectionCopy: {
    marginTop: 10,
  },
  assignedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 8,
  },
  assignedText: {
    flex: 1,
  },
  checkCard: {
    marginTop: 14,
  },
  checkHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  checkHeadText: {
    flex: 1,
  },
  checkHeadCopy: {
    marginTop: 2,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 50,
    paddingVertical: 9,
    paddingHorizontal: 16,
  },
  checkCircle: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breath: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginTop: 34,
  },
  breathText: {
    gap: 2,
  },
  sessionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingHorizontal: 22,
    paddingTop: 12,
  },
  sessionChain: {
    flex: 1,
  },
  sessionTitle: {
    paddingHorizontal: 22,
    marginTop: 8,
  },
  sessionBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingBottom: 8,
  },
  timerCard: {
    width: '100%',
    maxWidth: 440,
    padding: 20,
    paddingTop: 18,
  },
  timerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 26,
  },
  timerCenter: {
    alignItems: 'center',
    paddingTop: 22,
    paddingBottom: 20,
  },
  timerValue: {
    textAlign: 'center',
  },
  sessionProgress: {
    width: 196,
    marginTop: 16,
  },
  sessionNote: {
    marginTop: 12,
    minHeight: 20,
    textAlign: 'center',
  },
  extendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  extendPill: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    ...squircle(999),
  },
  nextStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: 20,
    width: '100%',
    maxWidth: 340,
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  nextCircle: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1,
  },
  nextText: {
    flex: 1,
    gap: 3,
  },
  controls: {
    alignItems: 'center',
    paddingBottom: 20,
    paddingTop: 8,
    gap: 12,
  },
  controlLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  controlDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
  },
  pauseButton: {
    width: 66,
    height: 66,
    ...squircle(33),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeUpControls: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: 22,
  },
  timeUpCopy: {
    textAlign: 'center',
    marginBottom: 12,
  },
  timeUpSecondary: {
    alignSelf: 'center',
    marginTop: 6,
  },
  takeover: {
    flex: 1,
    paddingHorizontal: 22,
    paddingBottom: 24,
  },
  takeoverTop: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  takeoverBody: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 20,
  },
  takeoverCopy: {
    marginTop: 16,
    maxWidth: 300,
  },
  pacer: {
    marginTop: 34,
    alignItems: 'flex-start',
  },
  takeoverBottom: {
    paddingTop: 8,
  },
  release: {
    marginTop: 10,
  },
  takeoverNote: {
    textAlign: 'center',
    marginTop: 14,
  },
  reviewScroll: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 36,
  },
  celebrateBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  reviewLabel: {
    marginBottom: 6,
  },
  reviewTitle: {
    marginTop: 2,
  },
  reviewCopy: {
    marginTop: 10,
    maxWidth: 310,
  },
  reviewCard: {
    marginTop: 26,
    padding: 16,
  },
  reviewCardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  reviewChain: {
    flex: 1,
  },
  reviewMeter: {
    marginTop: 10,
  },
  nextCard: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  nextTitle: {
    marginTop: 4,
  },
  nextMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  reviewFoot: {
    marginTop: 22,
    padding: 14,
  },
  reviewFootRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  levelLine: {
    marginTop: 10,
  },
  reviewPrimary: {
    marginTop: 24,
  },
  reviewSecondary: {
    alignSelf: 'center',
    marginTop: 12,
  },
  missing: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingBottom: 60,
  },
  missingTitle: {
    marginTop: 10,
  },
  missingCopy: {
    marginTop: 12,
    maxWidth: 290,
  },
  missingButton: {
    marginTop: 28,
    maxWidth: 320,
  },
  pressed: {
    opacity: 0.55,
  },
});
