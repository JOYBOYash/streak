import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { Button, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { FadeUp } from '@/components/FadeUp';
import { Icon } from '@/components/Icon';
import { ListGroup, ListRow } from '@/components/List';
import { PressableScale } from '@/components/PressableScale';
import { ProgressLine, SegmentedProgress } from '@/components/ProgressLine';
import { Screen } from '@/components/Screen';
import { SliderField } from '@/components/SliderField';
import { TaskPickerSheet } from '@/components/TaskPickerSheet';
import { formatHeaderDate, formatTimestampTime } from '@/lib/date';
import { useHaptics } from '@/lib/haptics';
import { SESSION_MAX, SESSION_MIN, SESSION_STEP } from '@/lib/practice';
import {
  activeChain as selectActiveChain,
  activeTasks,
  chainTasksDone,
  finishedToday,
  focusTask as selectFocusTask,
  nextChainTask,
  openChains,
  practiceStreak,
  todayGoal,
} from '@/lib/selectors';
import { useStore } from '@/store';
import type { SessionLength } from '@/store/types';
import { useTheme } from '@/theme';

export default function TodayScreen() {
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [upNextOpen, setUpNextOpen] = useState(true);
  const [doneOpen, setDoneOpen] = useState(false);
  const [durationOverride, setDurationOverride] = useState<{
    key: string;
    minutes: SessionLength;
  } | null>(null);

  const { settings } = state;
  const goal = todayGoal(state.sessions, settings.dailyGoalMinutes);
  const streak = practiceStreak(state.sessions, settings.dailyGoalMinutes);
  const chain = selectActiveChain(state);
  const step = chain ? nextChainTask(chain) : null;
  const quick = selectFocusTask(state);
  const waiting = openChains(state.chains).filter((item) => item.id !== chain?.id);
  const finished = finishedToday(state);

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
  const otherTasks = activeTasks(state.tasks).filter((task) => task.id !== heroQuick?.id);
  const otherChains = heroWaiting ? waiting.slice(1) : waiting;
  const upNextCount = chainUpcoming.length + otherTasks.length + otherChains.length;

  function startFocus(minutes: SessionLength) {
    haptics.soft();
    router.push({ pathname: '/focus', params: { minutes: String(minutes) } });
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

  function addTask() {
    setAddOpen(false);
    haptics.soft();
    router.push('/task/new');
  }

  function newChain() {
    setAddOpen(false);
    haptics.soft();
    router.push('/chain/edit');
  }

  function chooseTask(id: string) {
    haptics.select();
    actions.setActiveChain(null);
    actions.setFocusTask(id);
    setUpNextOpen(false);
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

  const timerSelector = (
    <View style={styles.timerBlock}>
      <SliderField
        label="Duration"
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
    </View>
  );

  return (
    <>
      <Screen bottomPadding={112}>
        <FadeUp>
          <View style={styles.header}>
            <View style={styles.headerTitle}>
              <AppText variant="eyebrow" tone="faint">
                {formatHeaderDate().toUpperCase()}
              </AppText>
              <AppText variant="pageTitle">Today</AppText>
            </View>
            <View style={styles.headerActions}>
              <PressableScale
                onPress={() => {
                  haptics.select();
                  router.navigate('/streak');
                }}
                accessibilityRole="button"
                accessibilityLabel={`${streak} day streak. Open streak.`}
                style={styles.streakLink}
                pressedStyle={styles.pressed}
                scaleTo={0.96}
              >
                <Icon name="flame" size={16} color={colors.muted} strokeWidth={1.9} />
                <AppText variant="bodyStrong">{streak}</AppText>
              </PressableScale>
              <PressableScale
                onPress={() => {
                  haptics.soft();
                  setAddOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Add task or chain"
                style={styles.addButton}
                pressedStyle={styles.pressed}
                scaleTo={0.94}
              >
                <Icon name="plus" size={21} color={colors.strong} strokeWidth={1.9} />
              </PressableScale>
            </View>
          </View>
        </FadeUp>

        {state.activeSession ? (
          <FadeUp delay={30}>
            <PressableScale
              onPress={resumeActiveSession}
              accessibilityRole="button"
              accessibilityLabel={`Resume ${state.activeSession.title}`}
              pressedStyle={styles.pressed}
              scaleTo={0.985}
            >
              <Card style={styles.resumeBanner}>
                <Icon name="play" size={16} color={colors.strong} strokeWidth={2} />
                <View style={styles.listText}>
                  <AppText variant="baseStrong" numberOfLines={1}>
                    {state.activeSession.title}
                  </AppText>
                  <AppText variant="base" tone="faint">
                    Timer running
                  </AppText>
                </View>
                <AppText variant="bodyStrong" tone="strong">
                  Resume
                </AppText>
              </Card>
            </PressableScale>
          </FadeUp>
        ) : null}

        <FadeUp delay={60}>
          <Card style={styles.hero} depth="hero">
            {heroChain && step ? (
              <>
                <View style={styles.heroTop}>
                  <AppText variant="eyebrow" tone="faint">
                    STEP {heroStepIndex + 1} OF {heroChain.tasks.length}
                  </AppText>
                  <TextButton
                    label="View chain"
                    tone="muted"
                    onPress={() => openChain(heroChain.id)}
                  />
                </View>
                <AppText variant="taskTitle" style={styles.heroTitle}>
                  {step.title}
                </AppText>
                <AppText variant="body" tone="muted" numberOfLines={1}>
                  {heroChain.title}
                </AppText>
                {step.deadline || heroChain.deadline ? (
                  <View style={styles.heroMeta}>
                    <DeadlineLabel
                      deadline={step.deadline ?? heroChain.deadline}
                      prefix={step.deadline ? 'Due' : 'Chain due'}
                    />
                  </View>
                ) : null}
                <View style={styles.heroMeter}>
                  <SegmentedProgress
                    total={heroChain.tasks.length}
                    done={chainTasksDone(heroChain)}
                    current={heroStepIndex}
                    height={4}
                  />
                </View>
                {timerSelector}
                <Button
                  label="Start"
                  onPress={() => startFocus(duration)}
                  right={`${duration} min`}
                  style={styles.heroButton}
                />
              </>
            ) : heroQuick ? (
              <>
                <View style={styles.heroTop}>
                  <AppText variant="eyebrow" tone="faint">
                    ONE THING
                  </AppText>
                  <TextButton
                    label="Change"
                    tone="muted"
                    onPress={() => {
                      haptics.select();
                      setPickerOpen(true);
                    }}
                  />
                </View>
                <AppText variant="taskTitle" style={styles.heroTitle}>
                  {heroQuick.title}
                </AppText>
                {timerSelector}
                <Button
                  label="Start"
                  onPress={() => startFocus(duration)}
                  right={`${duration} min`}
                  style={styles.heroButton}
                />
                <View style={styles.heroFoot}>
                  <TextButton
                    label="Edit"
                    tone="muted"
                    onPress={() => openTask(heroQuick.id)}
                  />
                  <TextButton label="Mark done" tone="muted" onPress={markQuickDone} />
                </View>
              </>
            ) : heroWaiting && waitingStep ? (
              <>
                <View style={styles.heroTop}>
                  <AppText variant="eyebrow" tone="faint">
                    NEXT CHAIN
                  </AppText>
                  <TextButton
                    label="View chain"
                    tone="muted"
                    onPress={() => openChain(heroWaiting.id)}
                  />
                </View>
                <AppText variant="taskTitle" style={styles.heroTitle}>
                  {heroWaiting.title}
                </AppText>
                <AppText variant="body" tone="muted" numberOfLines={1}>
                  Next: {waitingStep.title}
                </AppText>
                {waitingStep.deadline || heroWaiting.deadline ? (
                  <View style={styles.heroMeta}>
                    <DeadlineLabel
                      deadline={waitingStep.deadline ?? heroWaiting.deadline}
                      prefix={waitingStep.deadline ? 'Due' : 'Chain due'}
                    />
                  </View>
                ) : null}
                <View style={styles.heroMeter}>
                  <SegmentedProgress
                    total={heroWaiting.tasks.length}
                    done={chainTasksDone(heroWaiting)}
                    current={heroWaiting.tasks.findIndex(
                      (task) => task.id === waitingStep.id,
                    )}
                    height={4}
                  />
                </View>
                {timerSelector}
                <Button
                  label="Start chain"
                  onPress={() => startWaitingChain(heroWaiting.id)}
                  right={`${duration} min`}
                  style={styles.heroButton}
                />
              </>
            ) : goal.met ? (
              <>
                <AppText variant="eyebrow" tone="faint">
                  DONE FOR TODAY
                </AppText>
                <AppText variant="displaySmall" style={styles.heroTitle}>
                  Day kept.
                </AppText>
                <AppText variant="body" tone="muted">
                  {goal.minutes} min · {streak} {streak === 1 ? 'day' : 'days'}
                </AppText>
                <View style={styles.heroMeter}>
                  <ProgressLine progress={goal.progress} height={4} tone="strong" />
                </View>
                {waiting.length > 0 ? (
                  <Button
                    label={`Start ${waiting[0].title}`}
                    onPress={() => startWaitingChain(waiting[0].id)}
                    style={styles.heroButton}
                  />
                ) : otherTasks.length > 0 ? (
                  <Button
                    label={`Start ${otherTasks[0].title}`}
                    onPress={() => {
                      actions.setFocusTask(otherTasks[0].id);
                      startFocus(duration);
                    }}
                    style={styles.heroButton}
                  />
                ) : (
                  <Button
                    label="Add another task"
                    onPress={addTask}
                    style={styles.heroButton}
                  />
                )}
              </>
            ) : emptyHero ? (
              <>
                <AppText variant="eyebrow" tone="faint">
                  START
                </AppText>
                <AppText variant="displaySmall" style={styles.heroTitle}>
                  Pick one thing.
                </AppText>
                <Button label="Add a task" onPress={addTask} style={styles.heroButton} />
                <TextButton
                  label="Build a chain"
                  tone="muted"
                  onPress={newChain}
                  style={styles.heroAlt}
                />
              </>
            ) : null}
          </Card>
        </FadeUp>

        {heroQuick && quickSteps.length > 0 ? (
          <FadeUp delay={95}>
            <ListGroup style={styles.upgradeGroup}>
              <ListRow
                icon="chain"
                label="Turn into a chain"
                detail={`${quickSteps.length} ${quickSteps.length === 1 ? 'step' : 'steps'}`}
                onPress={convertHeroQuickToChain}
                showChevron
                last
              />
            </ListGroup>
          </FadeUp>
        ) : null}

        {upNextCount > 0 ? (
          <FadeUp delay={110}>
            <View style={styles.section}>
              <PressableScale
                onPress={() => {
                  haptics.select();
                  setUpNextOpen((open) => !open);
                }}
                accessibilityRole="button"
                accessibilityState={{ expanded: upNextOpen }}
                accessibilityLabel={`Up next, ${upNextCount} items`}
                pressedStyle={styles.pressed}
                scaleTo={0.99}
                style={styles.sectionToggle}
              >
                <AppText variant="eyebrow" tone="faint">
                  UP NEXT · {upNextCount}
                </AppText>
                <Icon
                  name={upNextOpen ? 'chevronDown' : 'chevronRight'}
                  size={15}
                  color={colors.faint}
                />
              </PressableScale>

              {upNextOpen ? (
                <ListGroup>
                  {chainUpcoming.map((item, index) => (
                    <ListRow
                      key={`next-${item.id}`}
                      icon="today"
                      label={item.title}
                      value={item.minutes ? `${item.minutes} min` : undefined}
                      detail={`Step ${item.position}`}
                      last={
                        index === chainUpcoming.length - 1 &&
                        otherTasks.length === 0 &&
                        otherChains.length === 0
                      }
                    />
                  ))}
                  {otherTasks.map((item, index) => (
                    <ListRow
                      key={`task-${item.id}`}
                      icon="target"
                      label={item.title}
                      detail={
                        item.steps.length > 0
                          ? `${item.steps.length} ${item.steps.length === 1 ? 'step' : 'steps'}`
                          : undefined
                      }
                      onPress={() => chooseTask(item.id)}
                      showChevron
                      last={index === otherTasks.length - 1 && otherChains.length === 0}
                    />
                  ))}
                  {otherChains.map((item, index) => {
                    const next = nextChainTask(item);
                    return (
                      <ListRow
                        key={`chain-${item.id}`}
                        icon="chain"
                        label={item.title}
                        detail={next ? `Next: ${next.title}` : 'All steps done'}
                        value={`${chainTasksDone(item)}/${item.tasks.length}`}
                        onPress={() => openChain(item.id)}
                        showChevron
                        last={index === otherChains.length - 1}
                      />
                    );
                  })}
                </ListGroup>
              ) : null}
            </View>
          </FadeUp>
        ) : null}

        {finished.length > 0 ? (
          <FadeUp delay={130}>
            <View style={styles.section}>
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
                <AppText variant="eyebrow" tone="faint">
                  DONE TODAY · {finished.length}
                </AppText>
                <Icon
                  name={doneOpen ? 'chevronDown' : 'chevronRight'}
                  size={15}
                  color={colors.faint}
                />
              </PressableScale>

              {doneOpen ? (
                <ListGroup>
                  {finished.slice(0, 6).map((item, index) => (
                    <ListRow
                      key={item.id}
                      icon="check"
                      label={item.title}
                      detail={item.chainTitle ?? undefined}
                      value={formatTimestampTime(item.completedAt)}
                      last={index === Math.min(finished.length, 6) - 1}
                    />
                  ))}
                </ListGroup>
              ) : null}
            </View>
          </FadeUp>
        ) : null}
      </Screen>

      <BottomSheet visible={addOpen} onClose={() => setAddOpen(false)} title="Add">
        <ListGroup style={styles.sheetGroup}>
          <ListRow
            icon="target"
            label="One task"
            onPress={addTask}
            showChevron
          />
          <ListRow
            icon="chain"
            label="A chain"
            detail="Connected steps"
            onPress={newChain}
            showChevron
            last
          />
        </ListGroup>
      </BottomSheet>

      <TaskPickerSheet
        visible={pickerOpen}
        tasks={activeTasks(state.tasks)}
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

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
    marginBottom: 4,
  },
  headerTitle: {
    gap: 2,
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  streakLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 4,
  },
  addButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderColor: 'transparent',
  },
  hero: {
    marginTop: 16,
    padding: 22,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 30,
  },
  heroTitle: {
    marginTop: 14,
    maxWidth: 460,
  },
  heroMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  heroMeter: {
    marginTop: 16,
  },
  timerBlock: {
    marginTop: 20,
  },
  heroButton: {
    marginTop: 14,
  },
  heroAlt: {
    alignSelf: 'center',
    marginTop: 6,
  },
  heroFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 6,
    minHeight: 34,
  },
  upgradeGroup: {
    marginTop: 14,
  },
  section: {
    marginTop: 20,
  },
  sectionToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    paddingVertical: 10,
    marginBottom: 2,
  },
  listText: {
    flex: 1,
    gap: 1,
  },
  sheetGroup: {
    marginTop: 4,
    marginBottom: 6,
  },
  pressed: {
    opacity: 0.6,
  },
});
