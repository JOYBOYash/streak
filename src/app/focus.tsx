import { router, useLocalSearchParams } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Button, IconButton, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { FadeUp } from '@/components/FadeUp';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { ProgressLine, SegmentedProgress } from '@/components/ProgressLine';
import { RingProgress } from '@/components/RingProgress';
import { TimerEdgeGlow } from '@/components/TimerEdgeGlow';
import { TimerTag } from '@/components/TimerTag';
import { formatTimer, plural } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import {
  cancelSessionEndNotification,
  scheduleSessionEndNotification,
} from '@/lib/notifications';
import {
  activeChain as selectActiveChain,
  activeTasks,
  chainTasksDone,
  focusTask as selectFocusTask,
  nextChainTask,
  practiceStreak,
  todayGoal,
} from '@/lib/selectors';
import { useStore } from '@/store';
import type { ActiveSession, SessionLength } from '@/store/types';
import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';
import { useResponsive } from '@/theme/layout';
import { radii } from '@/theme/tokens';

type Phase = 'session' | 'review';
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

function parseMinutes(value: string | string[] | undefined): SessionLength | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const minutes = raw ? Number(raw) : NaN;
  if (!Number.isFinite(minutes)) return null;
  const rounded = Math.round(minutes / 5) * 5;
  return rounded >= 5 && rounded <= 120 ? rounded : null;
}

function targetFromActive(saved: ActiveSession): FocusTarget {
  return {
    kind: saved.targetKind,
    title: saved.title,
    taskId: saved.taskId,
    chainId: saved.chainId,
    chainTaskId: saved.chainTaskId,
    chainTitle: saved.chainTitle,
    stepIndex: saved.stepIndex,
    stepCount: saved.stepCount,
    stepsDone: saved.stepsDone,
    deadline: saved.deadline,
    chainDeadline: saved.chainDeadline,
    minutes: saved.minutes,
  };
}

function toActiveSession(
  target: FocusTarget,
  duration: SessionLength,
  bonusMinutes: number,
  startedAt: number,
  baseElapsed: number,
  runStartedAt: number | null,
): ActiveSession {
  return {
    targetKind: target.kind,
    title: target.title,
    taskId: target.taskId,
    chainId: target.chainId,
    chainTaskId: target.chainTaskId,
    chainTitle: target.chainTitle,
    stepIndex: target.stepIndex,
    stepCount: target.stepCount,
    stepsDone: target.stepsDone,
    deadline: target.deadline,
    chainDeadline: target.chainDeadline,
    minutes: target.minutes,
    duration,
    bonusMinutes,
    startedAt,
    baseElapsed,
    runStartedAt,
  };
}

function formatSessionSeconds(seconds: number) {
  const safe = Math.max(1, Math.round(seconds));
  if (safe < 60) return `${safe} sec`;
  const minutes = Math.round(safe / 60);
  return minutes === 1 ? '1 min' : `${minutes} min`;
}

export default function FocusScreen() {
  const params = useLocalSearchParams<{ minutes?: string }>();
  const { state, actions } = useStore();
  const { colors, scheme } = useTheme();
  const { width: winWidth, isCompact, gutter } = useResponsive();
  const haptics = useHaptics();
  const dialSize = Math.min(286, Math.max(216, winWidth - 88));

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

  const routeMinutes = parseMinutes(params.minutes);
  const initialMinutes: SessionLength = routeMinutes ?? target?.minutes ?? state.settings.lastDuration;
  const [initial] = useState(() => {
    const now = Date.now();
    const saved = state.activeSession;
    if (saved) {
      const planned = (saved.duration + saved.bonusMinutes) * 60;
      const computedElapsed =
        saved.runStartedAt !== null
          ? Math.min(planned, saved.baseElapsed + (now - saved.runStartedAt) / 1000)
          : saved.baseElapsed;
      const shouldRun = saved.runStartedAt !== null && computedElapsed < planned;
      return {
        target: targetFromActive(saved),
        minutes: saved.duration,
        bonusMinutes: saved.bonusMinutes,
        startedAt: saved.startedAt,
        baseElapsed: computedElapsed,
        runStartedAt: shouldRun ? now : null,
        resumed: true,
      };
    }
    return {
      target,
      minutes: initialMinutes,
      bonusMinutes: 0,
      startedAt: now,
      baseElapsed: 0,
      runStartedAt: target ? now : null,
      resumed: false,
    };
  });

  const [phase, setPhase] = useState<Phase>('session');
  const [duration, setDuration] = useState<SessionLength>(initial.minutes);
  const [bonusMinutes, setBonusMinutes] = useState(initial.bonusMinutes);

  const [elapsed, setElapsed] = useState(initial.baseElapsed);
  const [runState, setRunState] = useState<RunState>(
    initial.runStartedAt !== null ? 'running' : 'paused',
  );
  const [gateOpen, setGateOpen] = useState(false);
  const [breakOpen, setBreakOpen] = useState(false);
  const [breakRemaining, setBreakRemaining] = useState(BREAK_SECONDS);
  const [endOpen, setEndOpen] = useState(false);
  const [willDiscard, setWillDiscard] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const baseElapsed = useRef(initial.baseElapsed);
  const runStartedAt = useRef<number | null>(initial.runStartedAt);
  const elapsedRef = useRef(initial.baseElapsed);
  const finishedRef = useRef(false);
  const gateShownRef = useRef(initial.baseElapsed >= GATE_SECONDS);
  const sessionStartedAt = useRef(initial.target ? initial.startedAt : 0);
  const breakEndsAt = useRef(0);
  const breakDone = useRef(false);
  const timeUpNotifiedRef = useRef(false);
  const sessionTarget = useRef<FocusTarget | null>(initial.target);
  const activeTarget = initial.resumed ? initial.target : target;

  const totalMinutes = duration + bonusMinutes;
  const plannedSeconds = totalMinutes * 60;
  const remaining = Math.max(0, plannedSeconds - elapsed);
  const timeUp = phase === 'session' && elapsed >= plannedSeconds;
  const nearEndThreshold = Math.min(60, Math.max(20, plannedSeconds * 0.2));
  const nearEndActive =
    phase === 'session' &&
    !gateOpen &&
    !breakOpen &&
    Boolean(activeTarget) &&
    remaining <= nearEndThreshold;
  const nearEndIntensity = !nearEndActive
    ? 0
    : timeUp
      ? 1
      : Math.min(1, Math.max(0.25, 1 - remaining / nearEndThreshold));
  const goal = todayGoal(state.sessions, state.settings.dailyGoalMinutes);
  const [mountedAt] = useState(() => Date.now());
  const streak = practiceStreak(
    state.sessions,
    state.settings.dailyGoalMinutes,
    mountedAt,
    state.settings.goalDays,
  );

  const finishSession = useCallback(
    (didComplete: boolean) => {
      if (finishedRef.current) return;
      const current = sessionTarget.current;
      if (!current) return;
      finishedRef.current = true;
      void cancelSessionEndNotification();
      actions.setActiveSession(null);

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
        const currentIdx = chainNow
          ? chainNow.tasks.findIndex((task) => task.id === current.chainTaskId)
          : -1;
        const followingBlock =
          chainNow && currentIdx >= 0 ? chainNow.tasks[currentIdx + 1] ?? null : null;
        const followingConditionMet =
          didComplete &&
          followingBlock?.kind === 'condition' &&
          followingBlock.condition &&
          seconds / 60 >= followingBlock.condition.thresholdMinutes;
        const autoDoneIds = new Set<string>([current.chainTaskId]);
        if (followingConditionMet && followingBlock) {
          autoDoneIds.add(followingBlock.id);
        }

        const wasLast = chainNow
          ? chainNow.tasks.every((task) => task.done || autoDoneIds.has(task.id))
          : false;
        const next = chainNow
          ? chainNow.tasks.find((task) => !task.done && !autoDoneIds.has(task.id)) ?? null
          : null;
        const stepsDone = chainNow
          ? chainNow.tasks.filter((task) => task.done || autoDoneIds.has(task.id)).length
          : current.stepsDone;

        if (didComplete) {
          actions.completeChainStep(current.chainId, current.chainTaskId);
          if (followingConditionMet && followingBlock) {
            actions.completeChainStep(current.chainId, followingBlock.id);
          }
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

  function beginSessionFor(nextTarget: FocusTarget, minutes: SessionLength) {
    const now = Date.now();
    sessionTarget.current = nextTarget;
    actions.updateSettings({ lastDuration: minutes });
    actions.setActiveSession(toActiveSession(nextTarget, minutes, 0, now, 0, now));
    void scheduleSessionEndNotification(nextTarget.title, minutes * 60);
    baseElapsed.current = 0;
    elapsedRef.current = 0;
    runStartedAt.current = now;
    sessionStartedAt.current = now;
    finishedRef.current = false;
    gateShownRef.current = false;
    breakDone.current = false;
    timeUpNotifiedRef.current = false;
    setDuration(minutes);
    setBonusMinutes(0);
    setElapsed(0);
    setGateOpen(false);
    setBreakOpen(false);
    setBreakRemaining(BREAK_SECONDS);
    setEndOpen(false);
    setRunState('running');
    setOutcome(null);
    setPhase('session');
    haptics.soft();
  }

  useEffect(() => {
    if (!initial.target) return;
    actions.updateSettings({ lastDuration: initial.minutes });
    actions.setActiveSession(
      toActiveSession(
        initial.target,
        initial.minutes,
        initial.bonusMinutes,
        initial.startedAt,
        initial.baseElapsed,
        initial.runStartedAt,
      ),
    );
    const remainingSec =
      (initial.minutes + initial.bonusMinutes) * 60 - initial.baseElapsed;
    if (initial.runStartedAt !== null && remainingSec > 2) {
      void scheduleSessionEndNotification(initial.target.title, remainingSec);
    }
    // The timer starts or resumes as soon as the screen opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        void cancelSessionEndNotification();
        if (sessionTarget.current) {
          actions.setActiveSession(
            toActiveSession(
              sessionTarget.current,
              duration,
              bonusMinutes,
              sessionStartedAt.current,
              plannedSeconds,
              null,
            ),
          );
        }
        if (!timeUpNotifiedRef.current) {
          timeUpNotifiedRef.current = true;
          haptics.soft();
        }
        return;
      }

      if (
        state.settings.checkInEnabled &&
        !gateShownRef.current &&
        next >= GATE_SECONDS &&
        plannedSeconds > GATE_SECONDS
      ) {
        gateShownRef.current = true;
        baseElapsed.current = next;
        elapsedRef.current = next;
        runStartedAt.current = null;
        setElapsed(next);
        setRunState('paused');
        setGateOpen(true);
        void cancelSessionEndNotification();
        if (sessionTarget.current) {
          actions.setActiveSession(
            toActiveSession(
              sessionTarget.current,
              duration,
              bonusMinutes,
              sessionStartedAt.current,
              next,
              null,
            ),
          );
        }
        haptics.soft();
        return;
      }

      elapsedRef.current = next;
      setElapsed(next);
    }, 300);

    return () => clearInterval(timer);
  }, [actions, bonusMinutes, duration, haptics, phase, plannedSeconds, runState, state.settings.checkInEnabled]);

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

  function openEndConfirm() {
    setWillDiscard(elapsedRef.current < 60);
    setEndOpen(true);
  }

  useEffect(() => {
    if (phase !== 'session') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      openEndConfirm();
      return true;
    });
    return () => subscription.remove();
  }, [phase]);

  function addTime(minutes: number) {
    const wasTimeUp = elapsedRef.current >= plannedSeconds - 0.01;
    const nextBonus = bonusMinutes + minutes;
    const nextPlannedSeconds = (duration + nextBonus) * 60;
    if (
      elapsedRef.current >= GATE_SECONDS ||
      (wasTimeUp && nextPlannedSeconds > GATE_SECONDS)
    ) {
      gateShownRef.current = true;
    }
    setBonusMinutes(nextBonus);
    const now = Date.now();
    if (wasTimeUp) {
      timeUpNotifiedRef.current = false;
      runStartedAt.current = now;
      setRunState('running');
    }
    if (sessionTarget.current) {
      const runningAt = wasTimeUp ? now : runStartedAt.current;
      actions.setActiveSession(
        toActiveSession(
          sessionTarget.current,
          duration,
          nextBonus,
          sessionStartedAt.current,
          baseElapsed.current,
          runningAt,
        ),
      );
      if (runningAt !== null) {
        const leftSec = Math.max(0, nextPlannedSeconds - elapsedRef.current);
        void scheduleSessionEndNotification(sessionTarget.current.title, leftSec);
      }
    }
    haptics.light();
  }

  function togglePause() {
    if (elapsedRef.current >= plannedSeconds) return;
    if (runState === 'running') {
      const next =
        runStartedAt.current !== null
          ? Math.min(
              plannedSeconds,
              baseElapsed.current + (Date.now() - runStartedAt.current) / 1000,
            )
          : baseElapsed.current;
      baseElapsed.current = next;
      elapsedRef.current = next;
      setElapsed(next);
      runStartedAt.current = null;
      setRunState('paused');
      void cancelSessionEndNotification();
      if (sessionTarget.current) {
        actions.setActiveSession(
          toActiveSession(
            sessionTarget.current,
            duration,
            bonusMinutes,
            sessionStartedAt.current,
            next,
            null,
          ),
        );
      }
    } else {
      const now = Date.now();
      runStartedAt.current = now;
      setRunState('running');
      if (sessionTarget.current) {
        actions.setActiveSession(
          toActiveSession(
            sessionTarget.current,
            duration,
            bonusMinutes,
            sessionStartedAt.current,
            baseElapsed.current,
            now,
          ),
        );
        const leftSec = Math.max(0, plannedSeconds - elapsedRef.current);
        void scheduleSessionEndNotification(sessionTarget.current.title, leftSec);
      }
    }
    haptics.select();
  }

  function stayThroughGate() {
    const now = Date.now();
    setGateOpen(false);
    runStartedAt.current = now;
    setRunState('running');
    if (sessionTarget.current) {
      actions.setActiveSession(
        toActiveSession(
          sessionTarget.current,
          duration,
          bonusMinutes,
          sessionStartedAt.current,
          baseElapsed.current,
          now,
        ),
      );
      void scheduleSessionEndNotification(
        sessionTarget.current.title,
        Math.max(0, plannedSeconds - elapsedRef.current),
      );
    }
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
    const now = Date.now();
    setBreakOpen(false);
    runStartedAt.current = now;
    setRunState('running');
    if (sessionTarget.current) {
      actions.setActiveSession(
        toActiveSession(
          sessionTarget.current,
          duration,
          bonusMinutes,
          sessionStartedAt.current,
          baseElapsed.current,
          now,
        ),
      );
      void scheduleSessionEndNotification(
        sessionTarget.current.title,
        Math.max(0, plannedSeconds - elapsedRef.current),
      );
    }
    haptics.select();
  }

  function confirmEnd() {
    setEndOpen(false);
    if (elapsedRef.current < 60) {
      void cancelSessionEndNotification();
      actions.setActiveSession(null);
      router.back();
      return;
    }
    finishSession(false);
  }

  function closeReview() {
    router.back();
  }

  function startNextStep() {
    if (!target) {
      closeReview();
      return;
    }
    beginSessionFor(target, target.minutes ?? duration);
  }

  const nextQuick = activeTasks(state.tasks).find(
    (item) => item.id !== outcome?.taskId,
  ) ?? null;

  function startNextQuickTask() {
    if (!nextQuick) {
      closeReview();
      return;
    }
    actions.setActiveChain(null);
    actions.setFocusTask(nextQuick.id);
    beginSessionFor(
      {
        kind: 'quick',
        title: nextQuick.title,
        taskId: nextQuick.id,
        chainId: null,
        chainTaskId: null,
        chainTitle: null,
        stepIndex: 0,
        stepCount: 0,
        stepsDone: 0,
        deadline: null,
        chainDeadline: null,
        minutes: null,
      },
      duration,
    );
  }

  const quickNow =
    activeTarget?.kind === 'quick'
      ? state.tasks.find((task) => task.id === activeTarget.taskId)
      : null;
  const nextQuickStep = quickNow?.steps.find((step) => !step.done) ?? null;

  function renderMissing() {
    return (
      <View style={styles.missing}>
        <AppText variant="pageTitle">Nothing to start.</AppText>
        <AppText variant="body" tone="muted" style={styles.missingCopy}>
          Pick a task on Today first.
        </AppText>
        <Button
          label="Back to Today"
          onPress={() => router.back()}
          style={styles.missingButton}
        />
      </View>
    );
  }

  function handleRetryFromRule() {
    if (!activeTarget || activeTarget.kind !== 'chain' || !activeTarget.chainId) {
      addTime(totalMinutes);
      return;
    }
    const chainNow = state.chains.find((c) => c.id === activeTarget.chainId) ?? null;
    const stepIdx =
      chainNow && activeTarget.chainTaskId
        ? chainNow.tasks.findIndex((t) => t.id === activeTarget.chainTaskId)
        : -1;
    const nextBlock = chainNow && stepIdx >= 0 ? chainNow.tasks[stepIdx + 1] ?? null : null;
    const rule = nextBlock?.kind === 'condition' ? nextBlock.condition : null;
    if (
      chainNow &&
      rule &&
      typeof rule.retryStepIndex === 'number' &&
      rule.retryStepIndex >= 0 &&
      rule.retryStepIndex <= stepIdx &&
      chainNow.tasks[rule.retryStepIndex]?.kind !== 'condition'
    ) {
      if (rule.retryStepIndex === stepIdx) {
        addTime(totalMinutes);
        return;
      }
      for (let i = rule.retryStepIndex; i < stepIdx; i += 1) {
        const block = chainNow.tasks[i];
        if (block?.done) {
          actions.toggleChainStep(chainNow.id, block.id);
        }
      }
      finishSession(false);
      return;
    }
    if (rule?.retryTarget === 'previous' && chainNow && stepIdx > 0) {
      let prevIdx = stepIdx - 1;
      while (prevIdx >= 0 && chainNow.tasks[prevIdx]?.kind === 'condition') {
        prevIdx -= 1;
      }
      if (prevIdx >= 0) {
        for (let i = prevIdx; i < stepIdx; i += 1) {
          const block = chainNow.tasks[i];
          if (block?.done) {
            actions.toggleChainStep(chainNow.id, block.id);
          }
        }
        finishSession(false);
        return;
      }
    }
    addTime(totalMinutes);
  }

  function renderSession() {
    if (!activeTarget) return null;

    const currentChain =
      activeTarget.kind === 'chain' && activeTarget.chainId
        ? state.chains.find((c) => c.id === activeTarget.chainId) ?? null
        : null;
    const currentStepIdx =
      currentChain && activeTarget.chainTaskId
        ? currentChain.tasks.findIndex((t) => t.id === activeTarget.chainTaskId)
        : -1;
    const currentBlock =
      currentChain && currentStepIdx >= 0 ? currentChain.tasks[currentStepIdx] : null;
    const followingBlock =
      currentChain && currentStepIdx >= 0 ? currentChain.tasks[currentStepIdx + 1] ?? null : null;
    const pendingRule =
      followingBlock?.kind === 'condition' && followingBlock.condition
        ? followingBlock.condition
        : null;
    const ruleMet = pendingRule ? elapsed / 60 >= pendingRule.thresholdMinutes : true;
    const isBreakBlock = currentBlock?.kind === 'break';

    const stageLabel = timeUp
      ? "TIME'S UP"
      : runState === 'paused'
        ? 'PAUSED'
        : isBreakBlock
          ? 'BREAK'
          : 'FOCUS';
    const sessionStatus = timeUp
      ? null
      : runState === 'paused'
        ? bonusMinutes > 0
          ? `+${bonusMinutes} min added`
          : null
        : bonusMinutes > 0
          ? `+${bonusMinutes} min added`
          : null;

    return (
      <>
        <View style={[styles.sessionTop, { paddingHorizontal: gutter }]}>
          <IconButton
            name="close"
            onPress={openEndConfirm}
            label="Stop session"
            size={42}
            iconSize={18}
          />
          <View style={[styles.sessionChip, { backgroundColor: colors.tile }]}>
            <AppText variant="label" tone="strong" numberOfLines={1}>
              {activeTarget.kind === 'chain'
                ? `${activeTarget.chainTitle} · ${activeTarget.stepIndex + 1}/${activeTarget.stepCount}`
                : 'One thing'}
            </AppText>
          </View>
          <View style={styles.topSpacer} />
        </View>

        <View style={[styles.sessionBody, { paddingHorizontal: gutter }]}>
          <AppText
            variant={isCompact ? 'taskTitleSmall' : 'taskTitle'}
            numberOfLines={2}
            style={styles.sessionTitle}
          >
            {activeTarget.title}
          </AppText>

          <View style={styles.dialWrap}>
            <RingProgress
              progress={plannedSeconds === 0 ? 0 : elapsed / plannedSeconds}
              size={dialSize}
              strokeWidth={12}
            >
              <View style={styles.dialInner}>
                <AppText variant="eyebrow" tone="faint" style={styles.stageLabel}>
                  {stageLabel}
                </AppText>
                <AppText
                  variant="timer"
                  style={[
                    styles.timerValue,
                    isCompact && styles.timerCompact,
                  ]}
                >
                  {formatTimer(remaining)}
                </AppText>
                <View style={styles.statusSlot}>
                  {sessionStatus ? (
                    <View style={[styles.bonusChip, { backgroundColor: colors.tile }]}>
                      <AppText variant="label" tone="muted">
                        {sessionStatus}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              </View>
            </RingProgress>
          </View>

          {timeUp || runState === 'paused' ? (
            <View style={styles.extendRow}>
              <PressableScale
                onPress={() => addTime(5)}
                accessibilityRole="button"
                accessibilityLabel="Add 5 minutes"
                style={[
                  styles.extendButton,
                  squircle(radii.pill),
                  { backgroundColor: timeUp ? colors.ink : colors.tile },
                ]}
                pressedStyle={styles.pressed}
                scaleTo={0.95}
              >
                <AppText variant="button" tone={timeUp ? 'onInk' : 'strong'}>
                  +5 min
                </AppText>
              </PressableScale>
              <PressableScale
                onPress={() => addTime(15)}
                accessibilityRole="button"
                accessibilityLabel="Add 15 minutes"
                style={[
                  styles.extendButton,
                  squircle(radii.pill),
                  { backgroundColor: timeUp ? colors.ink : colors.tile },
                ]}
                pressedStyle={styles.pressed}
                scaleTo={0.95}
              >
                <AppText variant="button" tone={timeUp ? 'onInk' : 'strong'}>
                  +15 min
                </AppText>
              </PressableScale>
            </View>
          ) : null}

          {!timeUp && activeTarget.kind === 'quick' && nextQuickStep ? (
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
              scaleTo={0.99}
            >
              <View style={[styles.nextCheck, { borderColor: colors.borderHover }]} />
              <View style={styles.nextText}>
                <AppText variant="base" tone="faint">
                  Next step
                </AppText>
                <AppText variant="bodyStrong" tone="strong" numberOfLines={2}>
                  {nextQuickStep.title}
                </AppText>
              </View>
            </PressableScale>
          ) : null}
        </View>

        {timeUp ? (
          <FadeUp distance={8} style={[styles.timeUpControls, { paddingHorizontal: gutter }]}>
            {pendingRule && !ruleMet ? (
              <Card style={{ padding: 14, gap: 6, marginBottom: 4 }}>
                <AppText variant="eyebrow" tone="faint">
                  RULE CHECK · UNDER {pendingRule.thresholdMinutes}M
                </AppText>
                <AppText variant="baseStrong">
                  {pendingRule.elseAction === 'break'
                    ? `Else: take a ${pendingRule.elseMinutes} min break.`
                    : pendingRule.elseAction === 'retry'
                      ? pendingRule.retryTarget === 'previous'
                        ? 'Else: retry the previous step.'
                        : 'Else: retry this step.'
                      : `Else: add ${pendingRule.elseMinutes} min.`}
                </AppText>
              </Card>
            ) : pendingRule && ruleMet ? (
              <Card style={{ padding: 14, gap: 4, marginBottom: 4 }}>
                <AppText variant="eyebrow" tone="faint">
                  RULE MET · ≥ {pendingRule.thresholdMinutes}M
                </AppText>
                <AppText variant="baseStrong">
                  {pendingRule.thenAction === 'finish'
                    ? 'Ready to finish this chain.'
                    : 'Ready for the next block.'}
                </AppText>
              </Card>
            ) : null}

            {pendingRule && !ruleMet && pendingRule.elseAction === 'add_time' ? (
              <Button
                label={`Add ${pendingRule.elseMinutes} min (Else rule)`}
                onPress={() => addTime(pendingRule.elseMinutes)}
              />
            ) : null}

            {pendingRule && !ruleMet && pendingRule.elseAction === 'retry' ? (
              <Button
                label={
                  typeof pendingRule.retryStepIndex === 'number'
                    ? `Retry step ${pendingRule.retryStepIndex + 1}`
                    : pendingRule.retryTarget === 'previous'
                      ? 'Retry previous step'
                      : 'Retry current step'
                }
                onPress={handleRetryFromRule}
              />
            ) : null}

            <Button
              label={
                activeTarget.kind === 'chain'
                  ? pendingRule && !ruleMet
                    ? 'Mark done anyway'
                    : 'Mark step done'
                  : 'Mark task done'
              }
              variant={pendingRule && !ruleMet && pendingRule.elseAction === 'add_time' ? 'secondary' : 'primary'}
              onPress={() => finishSession(true)}
            />
            <TextButton
              label="Stop without finishing"
              tone="muted"
              onPress={() => finishSession(false)}
              style={styles.timeUpSecondary}
            />
          </FadeUp>
        ) : (
          <View style={[styles.controlsWrap, { paddingHorizontal: gutter }]}>
            <Card style={styles.controlDock} depth="raised">
              <PressableScale
                onPress={() => addTime(5)}
                accessibilityRole="button"
                accessibilityLabel="Add 5 minutes"
                style={[styles.dockPill, { backgroundColor: colors.tile }]}
                pressedStyle={styles.pressed}
                scaleTo={0.94}
              >
                <AppText variant="baseStrong">+5m</AppText>
              </PressableScale>

              <PressableScale
                onPress={togglePause}
                accessibilityRole="button"
                accessibilityLabel={runState === 'running' ? 'Pause session' : 'Resume session'}
                style={[
                  styles.playOrb,
                  depthStyle(scheme, 'button'),
                  { backgroundColor: colors.ink },
                ]}
                pressedStyle={{ backgroundColor: colors.inkHover }}
                scaleTo={0.92}
              >
                <Icon
                  name={runState === 'running' ? 'pause' : 'play'}
                  size={28}
                  color={colors.onInk}
                  strokeWidth={2.2}
                />
              </PressableScale>

              <PressableScale
                disabled
                accessibilityRole="button"
                accessibilityState={{ disabled: true }}
                accessibilityLabel="Done (available when timer finishes)"
                style={[
                  styles.dockPill,
                  { backgroundColor: colors.tile, opacity: 0.28 },
                ]}
                scaleTo={1}
              >
                <Icon name="check" size={16} color={colors.muted} strokeWidth={2.4} />
                <AppText variant="baseStrong" tone="muted">
                  Done
                </AppText>
              </PressableScale>
            </Card>
          </View>
        )}
      </>
    );
  }

  function renderGate() {
    return (
      <View style={styles.takeover}>
        <View style={styles.takeoverTop}>
          <AppText variant="eyebrow" tone="faint">
            15 MINUTES IN
          </AppText>
        </View>
        <View style={styles.takeoverBody}>
          <AppText variant="displaySmall">Keep going?</AppText>
          <AppText variant="body" tone="muted" style={styles.takeoverCopy}>
            Your minutes are safe.
          </AppText>
        </View>
        <View style={styles.takeoverBottom}>
          <Button label="Keep going" onPress={stayThroughGate} />
          <Button
            label="Take a 5-min break"
            variant="secondary"
            onPress={startBreak}
            style={styles.release}
          />
        </View>
      </View>
    );
  }

  function renderBreak() {
    return (
      <View style={styles.takeover}>
        <View style={styles.takeoverTop}>
          <AppText variant="eyebrow" tone="faint">
            BREAK
          </AppText>
        </View>
        <View style={styles.takeoverBody}>
          <AppText variant="timer">{formatTimer(breakRemaining)}</AppText>
          <AppText variant="body" tone="muted" style={styles.takeoverCopy}>
            {breakRemaining === 0 ? 'Break over.' : 'Look away. Stretch.'}
          </AppText>
        </View>
        <View style={styles.takeoverBottom}>
          <Button label="Back to focus" onPress={returnFromBreak} />
        </View>
      </View>
    );
  }

  function renderReview() {
    if (!outcome) return null;

    const hasNext = outcome.celebration === 'step' && Boolean(outcome.nextTitle);
    const label =
      outcome.celebration === 'chain'
        ? 'CHAIN DONE'
        : outcome.celebration === 'step'
          ? 'STEP DONE'
          : outcome.celebration === 'quick'
            ? 'TASK DONE'
            : 'SAVED';
    const title =
      outcome.celebration === 'chain'
        ? outcome.chainTitle ?? outcome.title
        : outcome.celebration === 'partial'
          ? 'Minutes saved.'
          : outcome.title;
    const copy =
      outcome.celebration === 'chain'
        ? `All ${outcome.chainStepCount} ${plural(outcome.chainStepCount, 'step')} done.`
        : outcome.celebration === 'quick'
          ? `${formatSessionSeconds(outcome.seconds)} focused.`
          : outcome.celebration === 'partial'
            ? `${formatSessionSeconds(outcome.seconds)} kept.`
            : null;

    return (
      <>
        <View style={styles.topBar}>
          <View style={styles.topSpacer} />
          <AppText variant="base" tone="faint">
            Session
          </AppText>
          <IconButton
            name="close"
            onPress={closeReview}
            label="Back to Today"
            size={40}
            iconSize={18}
          />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.reviewScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inner}>
            <FadeUp>
              <Card style={styles.reviewHero} depth="hero" inverted>
                <View style={styles.reviewBadge}>
                  <AppText variant="eyebrow" tone="onInk">
                    {label}
                  </AppText>
                </View>
                <AppText variant="pageTitle" tone="onInk" style={styles.reviewTitle}>
                  {title}
                </AppText>
                {copy ? (
                  <AppText variant="body" tone="onInk" style={styles.reviewCopy}>
                    {copy}
                  </AppText>
                ) : null}
                <View style={styles.reviewMeter}>
                  <ProgressLine progress={goal.progress} height={5} inverted />
                </View>
                <View style={styles.reviewFootRow}>
                  <View style={styles.streakRow}>
                    <Icon name="flame" size={15} color={colors.onInk} strokeWidth={2.2} />
                    <AppText variant="baseStrong" tone="onInk">
                      {streak} {streak === 1 ? 'day' : 'days'}
                    </AppText>
                  </View>
                  <AppText variant="base" tone="onInk" style={styles.dimOnInk}>
                    {goal.met
                      ? 'Goal done'
                      : `${goal.minutes}/${goal.goalMinutes} min today`}
                  </AppText>
                </View>
              </Card>

              {outcome.celebration === 'step' && outcome.nextTitle ? (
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
                    <AppText variant="baseStrong" tone="strong">
                      {outcome.chainStepsDone}/{outcome.chainStepCount}
                    </AppText>
                  </View>
                  <View style={styles.reviewMeter}>
                    <SegmentedProgress
                      total={outcome.chainStepCount}
                      done={outcome.chainStepsDone}
                      height={5}
                    />
                  </View>
                  <View style={[styles.nextCard, { borderTopColor: colors.border }]}>
                    <AppText variant="eyebrow" tone="faint">
                      NEXT STEP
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
                </Card>
              ) : null}
            </FadeUp>

            {hasNext ? (
              <>
                <Button
                  label="Next step"
                  onPress={startNextStep}
                  right={`${outcome.nextMinutes ?? duration} min`}
                  style={styles.reviewPrimary}
                />
                <TextButton
                  label="Back to Today"
                  tone="muted"
                  onPress={closeReview}
                  style={styles.reviewSecondary}
                />
              </>
            ) : outcome.celebration === 'quick' && nextQuick ? (
              <>
                <Button
                  label="Next task"
                  onPress={startNextQuickTask}
                  right={`${duration} min`}
                  style={styles.reviewPrimary}
                />
                <TextButton
                  label="Back to Today"
                  tone="muted"
                  onPress={closeReview}
                  style={styles.reviewSecondary}
                />
              </>
            ) : (
              <Button label="Back to Today" onPress={closeReview} style={styles.reviewPrimary} />
            )}
          </View>
        </ScrollView>
      </>
    );
  }

  const viewKey =
    phase === 'review' && outcome
      ? 'review'
      : !activeTarget
        ? 'missing'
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
          : !activeTarget
            ? renderMissing()
            : gateOpen
              ? renderGate()
              : breakOpen
                ? renderBreak()
                : renderSession()}
      </FadeUp>

      <TimerEdgeGlow active={nearEndActive} intensity={nearEndIntensity} />

      <ConfirmSheet
        visible={endOpen}
        title="Stop the timer?"
        message={
          willDiscard
            ? 'Under 1 min isn’t saved.'
            : activeTarget?.kind === 'chain'
              ? 'Your minutes count. This box stays open.'
              : 'Your minutes count. This task stays open.'
        }
        primaryLabel="Stop"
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
  sessionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 6,
    minHeight: 48,
  },
  sessionChip: {
    flexShrink: 1,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  sessionBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 12,
    gap: 24,
  },
  sessionTitle: {
    textAlign: 'center',
    maxWidth: 420,
  },
  dialWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  stageLabel: {
    marginBottom: 4,
  },
  timerValue: {
    fontSize: 58,
    lineHeight: 66,
    letterSpacing: -2,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  timerCompact: {
    fontSize: 48,
    lineHeight: 54,
  },
  statusSlot: {
    minHeight: 28,
    marginTop: 6,
    justifyContent: 'center',
  },
  bonusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  extendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    maxWidth: 320,
  },
  extendButton: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    maxWidth: 440,
    paddingHorizontal: 4,
    paddingVertical: 10,
  },
  nextCheck: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
  },
  nextText: {
    flex: 1,
    gap: 1,
  },
  controlsWrap: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    paddingBottom: 24,
    paddingTop: 8,
  },
  controlDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 999,
  },
  dockPill: {
    minWidth: 78,
    height: 50,
    borderRadius: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
  playOrb: {
    width: 72,
    height: 72,
    borderRadius: 36,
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
  timeUpSecondary: {
    alignSelf: 'center',
    marginTop: 8,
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
    marginTop: 12,
    maxWidth: 320,
  },
  takeoverBottom: {
    paddingTop: 8,
  },
  release: {
    marginTop: 10,
  },
  reviewScroll: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 36,
  },
  reviewHero: {
    padding: 24,
  },
  reviewBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(128, 128, 128, 0.24)',
    marginBottom: 12,
  },
  dimOnInk: {
    opacity: 0.72,
  },
  reviewTitle: {
    marginTop: 2,
  },
  reviewCopy: {
    marginTop: 6,
    maxWidth: 330,
    opacity: 0.78,
  },
  reviewCard: {
    marginTop: 24,
    padding: 18,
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
    marginTop: 6,
  },
  nextMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  reviewFoot: {
    marginTop: 20,
    padding: 16,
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
  reviewPrimary: {
    marginTop: 24,
  },
  reviewSecondary: {
    alignSelf: 'center',
    marginTop: 10,
  },
  missing: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingBottom: 60,
  },
  missingCopy: {
    marginTop: 10,
    maxWidth: 290,
  },
  missingButton: {
    marginTop: 26,
    maxWidth: 320,
  },
  pressed: {
    opacity: 0.55,
  },
});
