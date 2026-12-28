import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AddSheet } from '@/components/AddSheet';
import { AnimatedFlame } from '@/components/AnimatedFlame';
import { AppText } from '@/components/AppText';
import { Button, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChallengeInviteSheet } from '@/components/ChallengeInviteSheet';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { FadeUp } from '@/components/FadeUp';
import { Icon } from '@/components/Icon';
import { Illustration } from '@/components/Illustration';
import { OrbAura } from '@/components/OrbAura';
import { PressableScale } from '@/components/PressableScale';
import { SegmentedProgress } from '@/components/ProgressLine';
import { RingProgress } from '@/components/RingProgress';
import { Screen } from '@/components/Screen';
import { SliderField } from '@/components/SliderField';
import { TaskPickerSheet } from '@/components/TaskPickerSheet';
import { CHALLENGE_TOTAL_DAYS, getChallengeSummary } from '@/lib/challenge';
import { formatHeaderDate, formatShortDate, formatTimestampTime, startOfDay } from '@/lib/date';
import { formatDuration } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import {
  BAD_DAY_GOAL_MINUTES,
  SESSION_MAX,
  SESSION_MIN,
  SESSION_STEP,
} from '@/lib/practice';
import {
  activeChain as selectActiveChain,
  activeTasks,
  chainProgress,
  chainTasksDone,
  effectiveTodayGoalMinutes,
  finishedOnDay,
  finishedToday,
  focusTask as selectFocusTask,
  isBadDayActive,
  nextChainTask,
  openChains,
  practiceStreak,
  scheduledTasksForDay,
  sessionsForDay,
  todayGoal,
  weekChart,
} from '@/lib/selectors';
import { useStore } from '@/store';
import type { SessionLength, Task } from '@/store/types';
import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';
import { useResponsive } from '@/theme/layout';
import { radii } from '@/theme/tokens';

const EMPTY_SPARKS = [
  { label: 'Deep work', minutes: 25 },
  { label: 'Clear desk', minutes: 10 },
  { label: 'Study', minutes: 20 },
  { label: 'Inbox zero', minutes: 15 },
];

export default function TodayScreen() {
  const { state, actions } = useStore();
  const { colors, scheme } = useTheme();
  const { isCompact } = useResponsive();
  const haptics = useHaptics();
  const [now] = useState(() => Date.now());
  const todayStart = startOfDay(now);

  const [selectedDayMs, setSelectedDayMs] = useState<number>(todayStart);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [upNextOpen, setUpNextOpen] = useState(true);
  const [doneOpen, setDoneOpen] = useState(false);
  const [durationOverride, setDurationOverride] = useState<{
    key: string;
    minutes: SessionLength;
  } | null>(null);

  const { settings } = state;
  const badDayActive = isBadDayActive(settings, now);
  const effectiveGoal = effectiveTodayGoalMinutes(settings, now);
  const goal = todayGoal(state.sessions, effectiveGoal, now);
  const baseStreak = practiceStreak(
    state.sessions,
    settings.dailyGoalMinutes,
    now,
    settings.goalDays,
  );
  const streak =
    badDayActive && goal.met && !todayGoal(state.sessions, settings.dailyGoalMinutes, now).met
      ? baseStreak + 1
      : baseStreak;
  const week = weekChart(state.sessions, effectiveGoal, now);
  const showBadDayToggle =
    settings.dailyGoalMinutes > BAD_DAY_GOAL_MINUTES && (!goal.met || badDayActive);
  const activeChallenge = state.challenge?.active ? state.challenge : null;
  const challengeSummary = activeChallenge
    ? getChallengeSummary(activeChallenge, now)
    : null;
  const showChallengeInvite =
    state.onboarded && !state.challenge?.active && !state.challenge?.dismissedPrompt;
  const chain = selectActiveChain(state);
  const step = chain ? nextChainTask(chain) : null;
  const quick = selectFocusTask(state);
  const waiting = openChains(state.chains).filter((item) => item.id !== chain?.id);
  const finished = finishedToday(state);

  const viewingToday = startOfDay(selectedDayMs) === todayStart;

  const heroChain = chain && step ? chain : null;
  const heroQuick = !heroChain && quick ? quick : null;
  const heroWaiting =
    !heroChain && !heroQuick && !goal.met && waiting.length > 0 ? waiting[0] : null;
  const waitingStep = heroWaiting ? nextChainTask(heroWaiting) : null;

  const heroKey =
    heroChain && step
      ? `chain:${heroChain.id}:${step.id}`
      : heroQuick
        ? `task:${heroQuick.id}`
        : heroWaiting && waitingStep
          ? `chain:${heroWaiting.id}:${waitingStep.id}`
          : goal.met
            ? 'goal'
            : 'empty';
  const heroDefault: SessionLength =
    heroChain && step
      ? step.minutes ?? settings.lastDuration
      : heroWaiting && waitingStep
        ? waitingStep.minutes ?? settings.lastDuration
        : settings.lastDuration;
  const duration =
    durationOverride?.key === heroKey ? durationOverride.minutes : heroDefault;

  const emptyHero = !heroChain && !heroQuick && !heroWaiting && !goal.met;

  const heroStepIndex =
    heroChain && step ? heroChain.tasks.findIndex((task) => task.id === step.id) : 0;

  const chainUpcoming =
    heroChain && step
      ? heroChain.tasks
          .map((task, index) => ({ ...task, position: index + 1 }))
          .filter((task) => !task.done && task.id !== step.id)
          .slice(0, 4)
      : [];

  const quickSteps = heroQuick?.steps ?? [];
  const otherTasks = activeTasks(state.tasks, now).filter(
    (task) => task.id !== heroQuick?.id,
  );
  const otherChains = heroWaiting ? waiting.slice(1) : waiting;

  // Selected non-today page data
  const daySessions = sessionsForDay(state.sessions, selectedDayMs);
  const dayFinished = finishedOnDay(state, selectedDayMs);
  const dayScheduled = scheduledTasksForDay(state.tasks, selectedDayMs);
  const daySeconds = daySessions.reduce((sum, s) => sum + s.seconds, 0);

  const timelineItems: {
    key: string;
    title: string;
    meta?: string;
    right?: string;
    kind: 'step' | 'task' | 'chain';
    onPress?: () => void;
  }[] = [
    ...chainUpcoming.map((item) => ({
      key: `next-${item.id}`,
      title: item.title,
      meta: `Block ${item.position}`,
      right: item.minutes ? `${item.minutes}m` : undefined,
      kind: 'step' as const,
    })),
    ...otherTasks.map((item) => ({
      key: `task-${item.id}`,
      title: item.title,
      meta: item.steps.length > 0 ? `${item.steps.length} old steps` : 'One task',
      kind: 'task' as const,
      onPress: () => chooseTask(item.id),
    })),
    ...otherChains.map((item) => {
      const next = nextChainTask(item);
      return {
        key: `chain-${item.id}`,
        title: item.title,
        meta: next ? `Next: ${next.title}` : 'All blocks done',
        right: `${chainTasksDone(item)}/${item.tasks.length}`,
        kind: 'chain' as const,
        onPress: () => openChain(item.id),
      };
    }),
  ];

  function startFocus(minutes: SessionLength) {
    haptics.soft();
    router.push({ pathname: '/focus', params: { minutes: String(minutes) } });
  }

  function launchSpark(label: string, minutes: number) {
    haptics.success();
    const created = actions.addTask({ title: label, steps: [] });
    actions.setActiveChain(null);
    actions.setFocusTask(created.id);
    router.push({ pathname: '/focus', params: { minutes: String(minutes) } });
  }

  function startScheduledTask(task: Task) {
    haptics.success();
    actions.updateTask(task.id, { scheduledDate: null });
    actions.setActiveChain(null);
    actions.setFocusTask(task.id);
    router.push({
      pathname: '/focus',
      params: { minutes: String(task.plannedMinutes ?? duration) },
    });
  }

  function resumeActiveSession() {
    haptics.soft();
    router.push('/focus');
  }

  function startWaitingChain(targetChainId: string) {
    actions.setActiveChain(targetChainId);
    startFocus(duration);
  }

  function openChain(id: string) {
    haptics.select();
    router.push(`/chain/${id}`);
  }

  function openTask(id: string) {
    haptics.select();
    router.push(`/task/${id}`);
  }

  function addTask(dateOverride?: number) {
    haptics.soft();
    if (dateOverride !== undefined) {
      router.push({
        pathname: '/task/new',
        params: { scheduleDate: String(dateOverride) },
      });
      return;
    }
    router.push('/task/new');
  }

  function newChain() {
    haptics.soft();
    router.push('/chain/edit');
  }

  function chooseTask(id: string) {
    haptics.select();
    actions.setActiveChain(null);
    actions.setFocusTask(id);
  }

  function markQuickDone() {
    if (!heroQuick) return;
    actions.toggleTaskDone(heroQuick.id);
    haptics.success();
  }

  function convertHeroQuickToChain() {
    if (!heroQuick) return;
    haptics.soft();
    const created = actions.convertTaskToChain(heroQuick.id, false);
    if (created) {
      router.push({ pathname: '/chain/edit', params: { id: created.id } });
    }
  }

  function toggleBadDay() {
    haptics.select();
    if (badDayActive) {
      actions.updateSettings({ badDayDate: null });
      setDurationOverride(null);
    } else {
      actions.updateSettings({ badDayDate: todayStart });
      setDurationOverride({ key: heroKey, minutes: BAD_DAY_GOAL_MINUTES });
    }
  }

  const timerSlider = (
    <View style={styles.timerBlock}>
      <SliderField
        inverted
        label="Focus time"
        value={duration}
        min={SESSION_MIN}
        max={SESSION_MAX}
        step={SESSION_STEP}
        formatValue={(value) => `${value} min`}
        accessibilityLabel="Timer length"
        onChange={(value) => {
          setDurationOverride({ key: heroKey, minutes: value });
        }}
      />
      {showBadDayToggle ? (
        <PressableScale
          onPress={toggleBadDay}
          accessibilityRole="button"
          accessibilityState={{ selected: badDayActive }}
          accessibilityLabel={
            badDayActive ? 'Turn off 5 minute fallback' : 'Rough day fallback to 5 minutes'
          }
          scaleTo={0.95}
          style={[
            styles.badDayPill,
            {
              backgroundColor: badDayActive
                ? 'rgba(255, 255, 255, 0.22)'
                : 'rgba(128, 128, 128, 0.2)',
            },
          ]}
        >
          <AppText variant="label" tone="onInk" style={badDayActive ? undefined : styles.dimOnInk}>
            {badDayActive
              ? `${BAD_DAY_GOAL_MINUTES}m fallback on · Undo`
              : `Rough day? Just ${BAD_DAY_GOAL_MINUTES}m`}
          </AppText>
        </PressableScale>
      ) : null}
    </View>
  );

  const ringProgress = heroChain
    ? chainProgress(heroChain)
    : goal.progress;

  return (
    <>
      <Screen bottomPadding={126}>
        <View style={styles.cappedWrap}>
          <FadeUp>
            <View style={styles.header}>
              <View style={styles.headerTitle}>
                <AppText variant="eyebrow" tone="faint" numberOfLines={1}>
                  {formatHeaderDate(now).toUpperCase()}
                </AppText>
                <AppText variant="pageTitle">Today</AppText>
              </View>

              <PressableScale
                onPress={() => {
                  haptics.select();
                  router.navigate('/streak');
                }}
                accessibilityRole="button"
                accessibilityLabel={`${streak} day streak. Open streak.`}
                style={[
                  styles.streakChip,
                  squircle(radii.pill),
                  depthStyle(scheme, 'segment'),
                  { backgroundColor: colors.node, borderColor: colors.borderStrong },
                ]}
                pressedStyle={styles.pressed}
                scaleTo={0.94}
              >
                <RingProgress progress={goal.progress} size={28} strokeWidth={3}>
                  <AnimatedFlame size={15} active={streak > 0 || goal.met} />
                </RingProgress>
                <AppText variant="baseStrong">{streak}</AppText>
                {!isCompact ? (
                  <AppText variant="base" tone="faint">
                    {streak === 1 ? 'day' : 'days'}
                  </AppText>
                ) : null}
              </PressableScale>
            </View>
          </FadeUp>

          {state.activeSession ? (
            <FadeUp delay={30}>
              <PressableScale
                onPress={resumeActiveSession}
                accessibilityRole="button"
                accessibilityLabel={`Resume ${state.activeSession.title}`}
                pressedStyle={styles.pressed}
                scaleTo={0.98}
              >
                <Card style={styles.resumeBanner} depth="raised">
                  <View style={[styles.resumeOrb, { backgroundColor: colors.ink }]}>
                    <Icon name="play" size={14} color={colors.onInk} strokeWidth={2.2} />
                  </View>
                  <View style={styles.listText}>
                    <AppText variant="eyebrow" tone="faint">
                      IN PROGRESS
                    </AppText>
                    <AppText variant="cardTitle" numberOfLines={1}>
                      {state.activeSession.title}
                    </AppText>
                  </View>
                  <View style={[styles.resumePill, { backgroundColor: colors.tile }]}>
                    <AppText variant="baseStrong">Resume</AppText>
                  </View>
                </Card>
              </PressableScale>
            </FadeUp>
          ) : null}

          <FadeUp delay={40}>
            <PressableScale
              onPress={() => {
                haptics.select();
                router.push('/challenge');
              }}
              accessibilityRole="button"
              accessibilityLabel="Open Outlast Jan 12 challenge"
              pressedStyle={styles.pressed}
              scaleTo={0.985}
            >
              <Card style={styles.challengeBanner} depth="card">
                <View style={[styles.challengeIcon, { backgroundColor: colors.tile }]}>
                  <AnimatedFlame size={17} active />
                </View>
                <View style={styles.listText}>
                  <AppText variant="eyebrow" tone="faint">
                    {challengeSummary
                      ? `OUTLAST JAN 12 · DAY ${challengeSummary.currentDay}/${CHALLENGE_TOTAL_DAYS}`
                      : 'JAN 12 CHALLENGE'}
                  </AppText>
                  <AppText variant="cardTitle" numberOfLines={1}>
                    {activeChallenge
                      ? activeChallenge.resolution
                      : 'Outlast Jan 12 — 21-day selfie streak'}
                  </AppText>
                </View>
                <View
                  style={[
                    styles.challengePill,
                    {
                      backgroundColor: challengeSummary?.completedToday
                        ? colors.tile
                        : colors.ink,
                    },
                  ]}
                >
                  <AppText
                    variant="label"
                    tone={challengeSummary?.completedToday ? 'strong' : 'onInk'}
                  >
                    {challengeSummary
                      ? challengeSummary.completedToday
                        ? 'Done'
                        : 'Check in'
                      : 'Join'}
                  </AppText>
                </View>
              </Card>
            </PressableScale>
          </FadeUp>

          {/* Yearbook / Pagebook Spread */}
          <FadeUp delay={60}>
            <View style={styles.pagebook}>
              {/* Left Vertical Index Spine */}
              <View style={styles.spine}>
                {week.map((day, idx) => {
                  const isSelected = startOfDay(day.ms) === startOfDay(selectedDayMs);
                  const plannedCount = scheduledTasksForDay(state.tasks, day.ms).length;
                  const dateNum = new Date(day.ms).getDate();
                  const isFirst = idx === 0;
                  const isLast = idx === week.length - 1;

                  const activeBg = viewingToday ? colors.ink : colors.node;
                  const activeText = viewingToday ? 'onInk' : 'strong';

                  return (
                    <PressableScale
                      key={day.ms}
                      onPress={() => {
                        haptics.select();
                        setSelectedDayMs(day.ms);
                      }}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${formatShortDate(day.ms)}${day.isToday ? ', today' : ''}`}
                      scaleTo={0.94}
                      style={[
                        styles.spineTab,
                        isFirst && styles.spineFirst,
                        isLast && styles.spineLast,
                        isSelected
                          ? [
                              styles.spineTabActive,
                              {
                                backgroundColor: activeBg,
                                borderColor: viewingToday ? colors.ink : colors.borderStrong,
                              },
                            ]
                          : {
                              backgroundColor: colors.tile,
                              borderColor: colors.border,
                            },
                      ]}
                    >
                      <AppText
                        variant="base"
                        tone={isSelected ? activeText : 'faint'}
                        style={[
                          styles.spineLetter,
                          isSelected && viewingToday && styles.dimOnInk,
                        ]}
                      >
                        {day.initial}
                      </AppText>
                      <AppText
                        variant="baseStrong"
                        tone={isSelected ? activeText : day.met || day.isToday ? 'strong' : 'muted'}
                        style={styles.spineNum}
                      >
                        {dateNum}
                      </AppText>
                      {day.isToday && !isSelected ? (
                        <View
                          style={[
                            styles.spineTodayEdge,
                            { backgroundColor: colors.strong },
                          ]}
                        />
                      ) : day.met || plannedCount > 0 ? (
                        <View
                          style={[
                            styles.spineBar,
                            {
                              backgroundColor: day.met
                                ? isSelected && viewingToday
                                  ? colors.onInk
                                  : colors.strong
                                : isSelected && viewingToday
                                  ? colors.onInk
                                  : colors.muted,
                              opacity: !day.met ? 0.55 : 0.9,
                            },
                          ]}
                        />
                      ) : null}
                    </PressableScale>
                  );
                })}
              </View>

              {/* Right Open Page */}
              <View
                style={[
                  styles.pageSurface,
                  depthStyle(scheme, 'hero'),
                  {
                    backgroundColor: viewingToday ? colors.ink : colors.node,
                    borderColor: viewingToday ? colors.ink : colors.borderStrong,
                  },
                ]}
              >
                <FadeUp key={selectedDayMs} distance={8} style={styles.pageInner}>
                  {!viewingToday ? (
                    <DayPage
                      dayMs={selectedDayMs}
                      isPast={startOfDay(selectedDayMs) < todayStart}
                      sessions={daySessions}
                      finished={dayFinished}
                      scheduled={dayScheduled}
                      totalSeconds={daySeconds}
                      onBackToToday={() => {
                        haptics.select();
                        setSelectedDayMs(todayStart);
                      }}
                      onStartScheduled={startScheduledTask}
                      onPlanTask={() => addTask(selectedDayMs)}
                    />
                  ) : heroChain && step ? (
                    <>
                      <View style={styles.heroTop}>
                        <View style={styles.heroBadge}>
                          <AppText variant="eyebrow" tone="onInk">
                            BLOCK {heroStepIndex + 1}/{heroChain.tasks.length}
                          </AppText>
                        </View>
                        <TextButton
                          label="Chain"
                          tone="onInk"
                          style={styles.dimAction}
                          onPress={() => openChain(heroChain.id)}
                        />
                      </View>

                      <AppText variant="taskTitle" tone="onInk" style={styles.heroTitle}>
                        {step.title}
                      </AppText>
                      <AppText
                        variant="base"
                        tone="onInk"
                        numberOfLines={1}
                        style={styles.heroSub}
                      >
                        {heroChain.title}
                      </AppText>

                      {step.deadline || heroChain.deadline ? (
                        <View style={styles.heroMeta}>
                          <DeadlineLabel
                            inverted
                            deadline={step.deadline ?? heroChain.deadline}
                            prefix={step.deadline ? 'Due' : 'Chain'}
                          />
                        </View>
                      ) : null}

                      <View style={styles.orbSection}>
                        <StartCircleOrb
                          progress={ringProgress}
                          label="Start"
                          sublabel={`${duration}m`}
                          onPress={() => startFocus(duration)}
                        />
                      </View>

                      <View style={styles.heroMeter}>
                        <SegmentedProgress
                          inverted
                          total={heroChain.tasks.length}
                          done={chainTasksDone(heroChain)}
                          current={heroStepIndex}
                          height={4}
                        />
                      </View>

                      {timerSlider}
                    </>
                  ) : heroQuick ? (
                    <>
                      <View style={styles.heroTop}>
                        <View style={styles.heroBadge}>
                          <AppText variant="eyebrow" tone="onInk">
                            ONE THING
                          </AppText>
                        </View>
                        <TextButton
                          label="Swap"
                          tone="onInk"
                          style={styles.dimAction}
                          onPress={() => {
                            haptics.select();
                            setPickerOpen(true);
                          }}
                        />
                      </View>

                      <AppText variant="taskTitle" tone="onInk" style={styles.heroTitle}>
                        {heroQuick.title}
                      </AppText>

                      <View style={styles.orbSection}>
                        <StartCircleOrb
                          progress={goal.progress}
                          label="Start"
                          sublabel={`${duration}m`}
                          onPress={() => startFocus(duration)}
                        />
                      </View>

                      {timerSlider}

                      <View style={styles.heroFoot}>
                        <TextButton
                          label="Edit"
                          tone="onInk"
                          style={styles.dimAction}
                          onPress={() => openTask(heroQuick.id)}
                        />
                        <TextButton
                          label="Mark done"
                          tone="onInk"
                          style={styles.dimAction}
                          onPress={markQuickDone}
                        />
                      </View>
                    </>
                  ) : heroWaiting && waitingStep ? (
                    <>
                      <View style={styles.heroTop}>
                        <View style={styles.heroBadge}>
                          <AppText variant="eyebrow" tone="onInk">
                            NEXT CHAIN
                          </AppText>
                        </View>
                        <TextButton
                          label="View"
                          tone="onInk"
                          style={styles.dimAction}
                          onPress={() => openChain(heroWaiting.id)}
                        />
                      </View>

                      <AppText variant="taskTitle" tone="onInk" style={styles.heroTitle}>
                        {heroWaiting.title}
                      </AppText>
                      <AppText
                        variant="base"
                        tone="onInk"
                        numberOfLines={1}
                        style={styles.heroSub}
                      >
                        Next: {waitingStep.title}
                      </AppText>

                      <View style={styles.orbSection}>
                        <StartCircleOrb
                          progress={chainProgress(heroWaiting)}
                          label="Start"
                          sublabel={`${duration}m`}
                          onPress={() => startWaitingChain(heroWaiting.id)}
                        />
                      </View>

                      {timerSlider}
                    </>
                  ) : goal.met ? (
                    <>
                      <View style={styles.heroBadge}>
                        <AppText variant="eyebrow" tone="onInk">
                          DAY KEPT
                        </AppText>
                      </View>
                      <AppText variant="displaySmall" tone="onInk" style={styles.heroTitle}>
                        {goal.minutes} min done.
                      </AppText>
                      <AppText variant="base" tone="onInk" style={styles.heroSub}>
                        {streak} {streak === 1 ? 'day' : 'days'} streak
                      </AppText>

                      <View style={styles.orbSection}>
                        <StartCircleOrb
                          progress={1}
                          icon="check"
                          label={
                            waiting.length > 0 || otherTasks.length > 0
                              ? 'Next'
                              : 'Add'
                          }
                          sublabel="keep going"
                          onPress={() => {
                            if (waiting.length > 0) {
                              startWaitingChain(waiting[0].id);
                            } else if (otherTasks.length > 0) {
                              actions.setFocusTask(otherTasks[0].id);
                              startFocus(duration);
                            } else {
                              addTask();
                            }
                          }}
                        />
                      </View>
                    </>
                  ) : emptyHero ? (
                    <>
                      <View style={styles.heroBadge}>
                        <AppText variant="eyebrow" tone="onInk">
                          READY
                        </AppText>
                      </View>
                      <AppText variant="displaySmall" tone="onInk" style={styles.heroTitle}>
                        Pick one thing.
                      </AppText>

                      <View style={styles.orbSection}>
                        <StartCircleOrb
                          progress={0}
                          icon="plus"
                          label="Add"
                          sublabel="one task"
                          onPress={() => addTask()}
                        />
                      </View>

                      <View style={styles.sparkRow}>
                        {EMPTY_SPARKS.map((spark) => (
                          <PressableScale
                            key={spark.label}
                            onPress={() => launchSpark(spark.label, spark.minutes)}
                            accessibilityRole="button"
                            accessibilityLabel={`Start ${spark.label} for ${spark.minutes} minutes`}
                            style={styles.sparkChip}
                            pressedStyle={{ opacity: 0.7 }}
                            scaleTo={0.94}
                          >
                            <AppText variant="label" tone="onInk">
                              {spark.label}
                            </AppText>
                            <AppText variant="label" tone="onInk" style={styles.dimOnInk}>
                              {spark.minutes}m
                            </AppText>
                          </PressableScale>
                        ))}
                      </View>

                      <TextButton
                        label="Build a chain"
                        tone="onInk"
                        onPress={newChain}
                        style={styles.heroAlt}
                      />
                    </>
                  ) : null}
                </FadeUp>
              </View>
            </View>
          </FadeUp>

          {viewingToday && heroQuick && quickSteps.length > 0 ? (
            <FadeUp delay={95}>
              <PressableScale
                onPress={convertHeroQuickToChain}
                accessibilityRole="button"
                accessibilityLabel="Turn task into a chain"
                scaleTo={0.985}
                style={styles.upgradeWrap}
              >
                <Card style={styles.upgradeCard}>
                  <View style={[styles.upgradeIcon, { backgroundColor: colors.tile }]}>
                    <Icon name="chain" size={16} color={colors.strong} strokeWidth={2} />
                  </View>
                  <View style={styles.listText}>
                    <AppText variant="cardTitle">Turn into a chain</AppText>
                    <AppText variant="base" tone="faint">
                      {quickSteps.length} {quickSteps.length === 1 ? 'step' : 'steps'}
                    </AppText>
                  </View>
                  <Icon name="chevronRight" size={16} color={colors.faint} />
                </Card>
              </PressableScale>
            </FadeUp>
          ) : null}

          {viewingToday && timelineItems.length > 0 ? (
            <FadeUp delay={110}>
              <PressableScale
                onPress={() => {
                  haptics.select();
                  setUpNextOpen((open) => !open);
                }}
                accessibilityRole="button"
                accessibilityState={{ expanded: upNextOpen }}
                accessibilityLabel={`Up next, ${timelineItems.length} items`}
                pressedStyle={styles.pressed}
                scaleTo={0.99}
                style={styles.sectionToggle}
              >
                <AppText variant="section">Up next</AppText>
                <View style={styles.toggleMeta}>
                  <View style={[styles.countBadge, { backgroundColor: colors.tile }]}>
                    <AppText variant="label" tone="muted">
                      {timelineItems.length}
                    </AppText>
                  </View>
                  <Icon
                    name={upNextOpen ? 'chevronDown' : 'chevronRight'}
                    size={16}
                    color={colors.faint}
                  />
                </View>
              </PressableScale>

              {upNextOpen ? (
                <View style={styles.timeline}>
                  {timelineItems.map((item, index) => {
                    const isLast = index === timelineItems.length - 1;
                    return (
                      <View key={item.key} style={styles.timelineRow}>
                        <View style={styles.rail}>
                          <View
                            style={[
                              styles.nodeDot,
                              {
                                borderColor:
                                  item.kind === 'chain' ? colors.strong : colors.borderStrong,
                                backgroundColor:
                                  item.kind === 'chain' ? colors.strong : colors.bg,
                              },
                            ]}
                          />
                          {!isLast ? (
                            <View
                              style={[styles.railLine, { backgroundColor: colors.borderStrong }]}
                            />
                          ) : null}
                        </View>

                        <PressableScale
                          onPress={item.onPress}
                          disabled={!item.onPress}
                          accessibilityRole={item.onPress ? 'button' : 'text'}
                          accessibilityLabel={item.title}
                          style={[
                            styles.timelineCard,
                            squircle(radii.row),
                            depthStyle(scheme, 'card'),
                            { backgroundColor: colors.node, borderColor: colors.border },
                          ]}
                          pressedStyle={item.onPress ? { backgroundColor: colors.tile } : null}
                          scaleTo={0.985}
                        >
                          <View style={styles.listText}>
                            <AppText variant="cardTitle" numberOfLines={2}>
                              {item.title}
                            </AppText>
                            {item.meta ? (
                              <AppText variant="base" tone="faint" numberOfLines={1}>
                                {item.meta}
                              </AppText>
                            ) : null}
                          </View>
                          {item.right ? (
                            <View style={[styles.metaChip, { backgroundColor: colors.tile }]}>
                              <AppText variant="label" tone="muted">
                                {item.right}
                              </AppText>
                            </View>
                          ) : null}
                          {item.onPress ? (
                            <Icon name="chevronRight" size={16} color={colors.faint} />
                          ) : null}
                        </PressableScale>
                      </View>
                    );
                  })}
                </View>
              ) : null}
            </FadeUp>
          ) : null}

          {viewingToday && finished.length > 0 ? (
            <FadeUp delay={130}>
              <PressableScale
                onPress={() => {
                  haptics.select();
                  setDoneOpen((open) => !open);
                }}
                accessibilityRole="button"
                accessibilityState={{ expanded: doneOpen }}
                accessibilityLabel={`Done today, ${finished.length} items`}
                pressedStyle={styles.pressed}
                scaleTo={0.99}
                style={styles.sectionToggle}
              >
                <AppText variant="section">Done today</AppText>
                <View style={styles.toggleMeta}>
                  <View style={[styles.countBadge, { backgroundColor: colors.ink }]}>
                    <AppText variant="label" tone="onInk">
                      {finished.length}
                    </AppText>
                  </View>
                  <Icon
                    name={doneOpen ? 'chevronDown' : 'chevronRight'}
                    size={16}
                    color={colors.faint}
                  />
                </View>
              </PressableScale>

              {doneOpen ? (
                <Card padded={false} style={styles.doneCard}>
                  {finished.slice(0, 6).map((item, index) => (
                    <View
                      key={item.id}
                      style={[
                        styles.doneRow,
                        index > 0 && {
                          borderTopWidth: StyleSheet.hairlineWidth,
                          borderTopColor: colors.border,
                        },
                      ]}
                    >
                      <View style={[styles.doneCheck, { backgroundColor: colors.ink }]}>
                        <Icon name="check" size={11} color={colors.onInk} strokeWidth={2.5} />
                      </View>
                      <View style={styles.listText}>
                        <AppText variant="cardTitle" numberOfLines={1}>
                          {item.title}
                        </AppText>
                        {item.chainTitle ? (
                          <AppText variant="base" tone="faint" numberOfLines={1}>
                            {item.chainTitle}
                          </AppText>
                        ) : null}
                      </View>
                      <AppText variant="label" tone="faint">
                        {formatTimestampTime(item.completedAt)}
                      </AppText>
                    </View>
                  ))}
                </Card>
              ) : null}
            </FadeUp>
          ) : null}
        </View>
      </Screen>

      <AddSheet visible={addOpen} onClose={() => setAddOpen(false)} />

      <ChallengeInviteSheet
        visible={showChallengeInvite}
        onJoin={(resolution) => {
          actions.joinChallenge(resolution);
          router.push('/challenge');
        }}
        onDismiss={() => {
          haptics.select();
          actions.dismissChallengePrompt();
        }}
      />

      <TaskPickerSheet
        visible={pickerOpen}
        tasks={activeTasks(state.tasks, now)}
        selectedId={heroQuick?.id ?? null}
        onSelect={(task) => {
          actions.setFocusTask(task.id);
          setPickerOpen(false);
          haptics.select();
        }}
        onAdd={() => {
          setPickerOpen(false);
          addTask();
        }}
        onClose={() => setPickerOpen(false)}
      />
    </>
  );
}

function StartCircleOrb({
  label,
  sublabel,
  icon,
  onPress,
}: {
  progress?: number;
  label: string;
  sublabel?: string;
  icon?: 'play' | 'plus' | 'check';
  onPress: () => void;
}) {
  const { scheme } = useTheme();
  const [orbPressed, setOrbPressed] = useState(false);
  const [pulseToken, setPulseToken] = useState(0);

  // Light-mode hero card is dark (#1a1a1a) -> luminous pearl orb with dark label.
  // Dark-mode hero card is bright (#f0f0f0) -> smoked obsidian orb with light label.
  const isDarkHero = scheme !== 'dark';
  const labelColor = isDarkHero ? '#121212' : '#f5f5f5';
  const subColor = isDarkHero ? 'rgba(18,18,18,0.72)' : 'rgba(245,245,245,0.78)';

  function trigger() {
    setPulseToken((n) => n + 1);
    setTimeout(() => {
      onPress();
    }, 120);
  }

  return (
    <PressableScale
      onPress={trigger}
      onPressIn={() => setOrbPressed(true)}
      onPressOut={() => setOrbPressed(false)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.orbOuter}
      scaleTo={0.95}
    >
      <OrbAura
        size={158}
        darkSurface={isDarkHero}
        showDots
        pressed={orbPressed}
        pulseToken={pulseToken}
      />
      <View pointerEvents="none" style={styles.orbOverlayText}>
        {icon ? <Icon name={icon} size={22} color={labelColor} strokeWidth={2.4} /> : null}
        <AppText
          variant="baseStrong"
          style={[
            styles.orbLabel,
            !icon && styles.orbLabelSolo,
            { color: labelColor },
          ]}
        >
          {label}
        </AppText>
        {sublabel ? (
          <AppText variant="label" style={[styles.orbSub, { color: subColor }]}>
            {sublabel}
          </AppText>
        ) : null}
      </View>
    </PressableScale>
  );
}

function DayPage({
  dayMs,
  isPast,
  sessions,
  finished,
  scheduled,
  totalSeconds,
  onBackToToday,
  onStartScheduled,
  onPlanTask,
}: {
  dayMs: number;
  isPast: boolean;
  sessions: ReturnType<typeof sessionsForDay>;
  finished: ReturnType<typeof finishedOnDay>;
  scheduled: Task[];
  totalSeconds: number;
  onBackToToday: () => void;
  onStartScheduled: (task: Task) => void;
  onPlanTask: () => void;
}) {
  const { colors } = useTheme();
  const hasAny = sessions.length > 0 || finished.length > 0 || scheduled.length > 0;

  return (
    <View style={styles.dayPage}>
      <View style={styles.heroTop}>
        <AppText variant="eyebrow" tone="faint">
          {formatShortDate(dayMs).toUpperCase()}
        </AppText>
        <TextButton label="Today" tone="strong" onPress={onBackToToday} />
      </View>

      {hasAny ? (
        <AppText variant="taskTitle" style={styles.heroTitle}>
          {totalSeconds > 0
            ? `${formatDuration(totalSeconds)} focused`
            : `${scheduled.length} planned`}
        </AppText>
      ) : (
        <View style={styles.pageEmpty}>
          <Illustration name="empty-day" size={136} />
          <AppText variant="cardTitle" style={styles.emptyHeading}>
            {isPast ? 'Nothing logged' : 'Nothing planned'}
          </AppText>
          <AppText variant="base" tone="muted" style={styles.emptyCopy}>
            {isPast
              ? 'No focus sessions on this day.'
              : 'Add a task when you want to plan ahead.'}
          </AppText>
        </View>
      )}

      {scheduled.length > 0 ? (
        <View style={styles.pageSection}>
          <AppText variant="eyebrow" tone="faint" style={styles.pageSectionHead}>
            PLANNED · {scheduled.length}
          </AppText>
          {scheduled.map((task) => (
            <View
              key={task.id}
              style={[styles.pageItem, { backgroundColor: colors.tile }]}
            >
              <View style={styles.listText}>
                <AppText variant="cardTitle" numberOfLines={2}>
                  {task.title}
                </AppText>
                <AppText variant="label" tone="muted">
                  {task.plannedMinutes ? `${task.plannedMinutes} min` : 'One task'}
                </AppText>
              </View>
              <PressableScale
                onPress={() => onStartScheduled(task)}
                accessibilityRole="button"
                accessibilityLabel={`Start ${task.title}`}
                style={[styles.miniPlay, { backgroundColor: colors.ink }]}
                scaleTo={0.9}
              >
                <Icon name="play" size={14} color={colors.onInk} strokeWidth={2.4} />
              </PressableScale>
            </View>
          ))}
        </View>
      ) : null}

      {sessions.length > 0 ? (
        <View style={styles.pageSection}>
          <AppText variant="eyebrow" tone="faint" style={styles.pageSectionHead}>
            SESSIONS · {sessions.length}
          </AppText>
          {sessions.slice(0, 4).map((s) => (
            <View
              key={s.id}
              style={[styles.pageItem, { backgroundColor: colors.tile }]}
            >
              <View style={styles.listText}>
                <AppText variant="baseStrong" numberOfLines={1}>
                  {s.taskTitle || 'Focus session'}
                </AppText>
                <AppText variant="label" tone="faint">
                  {formatTimestampTime(s.startedAt)} – {formatTimestampTime(s.endedAt)}
                </AppText>
              </View>
              <AppText variant="baseStrong">{formatDuration(s.seconds)}</AppText>
            </View>
          ))}
        </View>
      ) : null}

      {!isPast ? (
        <Button
          label="Plan task for this day"
          icon={<Icon name="plus" size={16} color={colors.onInk} strokeWidth={2.4} />}
          onPress={onPlanTask}
          style={styles.pagePlanBtn}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cappedWrap: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
    marginBottom: 16,
  },
  headerTitle: {
    gap: 1,
    flexShrink: 1,
  },
  streakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 40,
    paddingLeft: 6,
    paddingRight: 13,
    paddingVertical: 5,
    borderWidth: StyleSheet.hairlineWidth,
  },
  resumeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  resumeOrb: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumePill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  challengeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  challengeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  challengePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pagebook: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  spine: {
    width: 50,
    paddingVertical: 22,
    justifyContent: 'space-between',
    gap: 5,
    zIndex: 3,
  },
  spineTab: {
    flex: 1,
    minHeight: 50,
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    gap: 1,
  },
  spineTabActive: {
    marginRight: -1,
    paddingRight: 1,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    zIndex: 5,
  },
  spineFirst: {
    borderTopLeftRadius: 16,
  },
  spineLast: {
    borderBottomLeftRadius: 16,
  },
  spineLetter: {
    fontSize: 10.5,
    lineHeight: 13,
  },
  spineNum: {
    fontSize: 13.5,
    lineHeight: 17,
    fontVariant: ['tabular-nums'],
  },
  spineBar: {
    width: 12,
    height: 2.5,
    borderRadius: 2,
    marginTop: 2,
  },
  spineTodayEdge: {
    position: 'absolute',
    left: 2,
    top: 12,
    bottom: 12,
    width: 3,
    borderRadius: 2,
  },
  pageSurface: {
    flex: 1,
    borderTopLeftRadius: 18,
    borderBottomLeftRadius: 18,
    borderTopRightRadius: 28,
    borderBottomRightRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 22,
    minHeight: 444,
    justifyContent: 'center',
    zIndex: 2,
  },
  pageInner: {
    flex: 1,
    justifyContent: 'space-between',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    minHeight: 30,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(128, 128, 128, 0.24)',
  },
  dimAction: {
    opacity: 0.78,
  },
  dimOnInk: {
    opacity: 0.72,
  },
  heroTitle: {
    marginTop: 12,
  },
  heroSub: {
    marginTop: 2,
    opacity: 0.72,
  },
  heroMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  orbSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  orbOuter: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 158,
    height: 158,
    position: 'relative',
  },
  orbOverlayText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  orbLabel: {
    marginTop: 2,
    fontSize: 14,
    lineHeight: 18,
  },
  orbLabelSolo: {
    marginTop: 0,
    fontSize: 17,
    lineHeight: 21,
  },
  orbSub: {
    fontSize: 12,
    lineHeight: 15,
    fontVariant: ['tabular-nums'],
  },
  heroMeter: {
    marginBottom: 14,
  },
  timerBlock: {
    marginTop: 4,
    gap: 10,
  },
  badDayPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  heroFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 6,
  },
  sparkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 6,
  },
  sparkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(128, 128, 128, 0.24)',
  },
  heroAlt: {
    alignSelf: 'center',
    marginTop: 10,
    opacity: 0.78,
  },
  dayPage: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 14,
  },
  pageSection: {
    gap: 8,
  },
  pageSectionHead: {
    paddingHorizontal: 2,
  },
  pageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  miniPlay: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageEmpty: {
    flex: 1,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptyHeading: {
    marginTop: 6,
  },
  emptyCopy: {
    textAlign: 'center',
  },
  pagePlanBtn: {
    marginTop: 8,
  },
  upgradeWrap: {
    marginTop: 16,
  },
  upgradeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  upgradeIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 10,
    paddingHorizontal: 2,
    minHeight: 32,
  },
  toggleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeline: {
    gap: 0,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  rail: {
    width: 18,
    alignItems: 'center',
    paddingTop: 24,
  },
  nodeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  railLine: {
    flex: 1,
    width: 2,
    marginTop: 4,
    marginBottom: -22,
    opacity: 0.6,
  },
  timelineCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 10,
    minHeight: 60,
  },
  metaChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  doneCard: {
    overflow: 'hidden',
  },
  doneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
    minHeight: 54,
  },
  doneCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listText: {
    flex: 1,
    gap: 1,
  },
  pressed: {
    opacity: 0.65,
  },
});
