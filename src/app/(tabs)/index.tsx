import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { FadeUp } from '@/components/FadeUp';
import { HeroMotif } from '@/components/HeroMotif';
import { Icon, type IconName } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { ProgressLine } from '@/components/ProgressLine';
import { Screen } from '@/components/Screen';
import { TaskPickerSheet } from '@/components/TaskPickerSheet';
import { TimerTag } from '@/components/TimerTag';
import { formatHeaderDate, formatTimestampTime } from '@/lib/date';
import { formatWeekTotal } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import {
  activeChain as selectActiveChain,
  activeTasks,
  chainProgress,
  chainTasksDone,
  finishedToday,
  focusTask as selectFocusTask,
  nextChainTask,
  openChains,
  practiceStreak,
  todayGoal,
  weekChart,
  weekSummary,
} from '@/lib/selectors';
import { useStore } from '@/store';
import { useTheme } from '@/theme';

function greetingForHour(hour = new Date().getHours()) {
  if (hour < 5) return 'A quiet start.';
  if (hour < 12) return 'Good morning.';
  if (hour < 17) return 'Good afternoon.';
  if (hour < 21) return 'Good evening.';
  return 'The day is winding down.';
}

export default function TodayScreen() {
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [pickerOpen, setPickerOpen] = useState(false);

  const { settings } = state;
  const goal = todayGoal(state.sessions, settings.dailyGoalMinutes);
  const streak = practiceStreak(state.sessions, settings.dailyGoalMinutes);
  const chain = selectActiveChain(state);
  const step = chain ? nextChainTask(chain) : null;
  const quick = selectFocusTask(state);
  const waiting = openChains(state.chains).filter((item) => item.id !== chain?.id);
  const finished = finishedToday(state);
  const week = weekChart(state.sessions, settings.dailyGoalMinutes);
  const summary = weekSummary(state.sessions, settings.dailyGoalMinutes);
  const todayIndex = week.findIndex((day) => day.isToday);
  const stepIndex = chain && step ? chain.tasks.findIndex((item) => item.id === step.id) : 0;

  const waitingHero = !chain && !quick && !goal.met && waiting.length > 0;
  const waitingRest = !chain && !quick ? (waitingHero ? waiting.slice(1) : waiting) : [];
  const otherTasks = !chain && !quick ? activeTasks(state.tasks).slice(0, 3) : [];
  const unfinishedSteps = quick ? quick.steps.filter((item) => !item.done) : [];

  const upNext =
    chain && step
      ? chain.tasks
          .map((item, index) => ({ ...item, index: index + 1 }))
          .filter((item) => !item.done && item.id !== step.id)
          .slice(0, 3)
      : quick
        ? quick.steps
            .map((item, index) => ({
              id: item.id,
              title: item.title,
              done: item.done,
              deadline: null as number | null,
              minutes: null as number | null,
              index: index + 1,
            }))
            .filter((item) => !item.done)
            .slice(0, 3)
        : [];

  const subtitle =
    chain && step
      ? `${chain.title}. One step at a time.`
      : quick
        ? 'One thing in view. The rest can wait.'
        : goal.met
          ? 'The day is kept. Anything more is a gift.'
          : waiting.length > 0
            ? 'A chain is waiting. Pick it back up.'
            : 'Name the smallest next step. That is enough to begin.';

  const waitingChain = waitingHero ? waiting[0] : null;
  const waitingStep = waitingChain ? nextChainTask(waitingChain) : null;

  function beginFocus() {
    haptics.soft();
    router.push('/focus');
  }

  function addThing() {
    haptics.soft();
    router.push('/task/new');
  }

  function newChain() {
    haptics.select();
    router.push('/chain/edit');
  }

  function markQuickDone() {
    if (!quick) return;
    actions.toggleTaskDone(quick.id);
    haptics.success();
  }

  return (
    <>
      <Screen bottomPadding={124}>
        <FadeUp>
          <View style={styles.headerRow}>
            <AppText variant="eyebrow" tone="faint" numberOfLines={1} style={styles.date}>
              {formatHeaderDate().toUpperCase()}
            </AppText>
            <PressableScale
              onPress={() => {
                haptics.select();
                router.navigate('/streak');
              }}
              accessibilityRole="button"
              accessibilityLabel={`${streak} day streak. Open streak.`}
              style={[
                styles.streakPill,
                { backgroundColor: colors.node, borderColor: colors.border },
              ]}
              pressedStyle={styles.pressed}
              scaleTo={0.95}
            >
              <Icon name="flame" size={15} color={colors.accent} />
              <AppText variant="baseStrong">{streak}</AppText>
              <AppText variant="base" tone="faint">
                {streak === 1 ? 'day' : 'days'}
              </AppText>
            </PressableScale>
          </View>

          <AppText variant="pageTitle" style={styles.greeting}>
            {greetingForHour()}
          </AppText>
          <AppText variant="body" tone="muted" style={styles.subtitle}>
            {subtitle}
          </AppText>
        </FadeUp>

        <FadeUp delay={60}>
          <Card style={styles.hero} depth="hero" decor={<HeroMotif />}>
            {chain && step ? (
              <>
                <View style={styles.heroTop}>
                  <StatusChip icon="chain" label="THE CHAIN IS OPEN" />
                  <AppText variant="base" tone="faint">
                    Step {stepIndex + 1} of {chain.tasks.length}
                  </AppText>
                </View>
                <AppText variant="taskTitle" style={styles.heroTitle}>
                  {step.title}
                </AppText>
                <AppText variant="base" tone="muted" numberOfLines={1} style={styles.chainName}>
                  {chain.title}
                </AppText>
                {step.deadline || chain.deadline || step.minutes ? (
                  <View style={styles.heroMeta}>
                    <DeadlineLabel
                      deadline={step.deadline ?? chain.deadline}
                      prefix={step.deadline ? 'Step due' : 'Chain due'}
                    />
                    <TimerTag minutes={step.minutes} tone="assigned" />
                  </View>
                ) : null}
                <View style={styles.heroMeter}>
                  <ProgressLine progress={chainProgress(chain)} height={4} />
                  <View style={styles.meterRow}>
                    <AppText variant="base" tone="faint">
                      {chainTasksDone(chain)} of {chain.tasks.length} steps done
                    </AppText>
                    <AppText variant="base" tone="faint">
                      {Math.round(chainProgress(chain) * 100)}%
                    </AppText>
                  </View>
                </View>
                <Button
                  label="Begin focus"
                  onPress={beginFocus}
                  right={`${step.minutes ?? settings.lastDuration} min`}
                  style={styles.heroButton}
                />
                <View style={styles.heroFoot}>
                  <AppText variant="base" tone="faint">
                    Only this step is in view.
                  </AppText>
                  <TextButton
                    label="Open chain"
                    onPress={() => {
                      haptics.select();
                      router.push(`/chain/${chain.id}`);
                    }}
                  />
                </View>
              </>
            ) : quick ? (
              <>
                <View style={styles.heroTop}>
                  <StatusChip icon="target" label="ONE THING" />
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
                  {quick.title}
                </AppText>
                <AppText variant="base" tone="muted" style={styles.quickMeta}>
                  {quick.steps.length > 0
                    ? `${quick.steps.length - unfinishedSteps.length} of ${quick.steps.length} small steps done`
                    : 'No steps. Just begin.'}
                </AppText>
                {quick.steps.length > 0 ? (
                  <View style={styles.heroMeter}>
                    <ProgressLine
                      progress={
                        (quick.steps.length - unfinishedSteps.length) / quick.steps.length
                      }
                      height={4}
                    />
                  </View>
                ) : null}
                <Button
                  label="Begin focus"
                  onPress={beginFocus}
                  right={`${settings.lastDuration} min`}
                  style={styles.heroButton}
                />
                <View style={styles.heroFoot}>
                  <View style={styles.footActions}>
                    <TextButton
                      label="Edit"
                      tone="muted"
                      onPress={() => {
                        haptics.select();
                        router.push(`/task/${quick.id}`);
                      }}
                    />
                    <TextButton label="Mark done" tone="muted" onPress={markQuickDone} />
                  </View>
                  <AppText variant="base" tone="faint">
                    The rest can wait.
                  </AppText>
                </View>
              </>
            ) : waitingChain && waitingStep ? (
              <>
                <View style={styles.heroTop}>
                  <StatusChip icon="clock" label="A CHAIN IS WAITING" />
                  <AppText variant="base" tone="faint">
                    {waitingChain.tasks.length} steps
                  </AppText>
                </View>
                <AppText variant="taskTitle" style={styles.heroTitle}>
                  {waitingChain.title}
                </AppText>
                <AppText variant="base" tone="muted" numberOfLines={1} style={styles.chainName}>
                  Next: {waitingStep.title}
                </AppText>
                {waitingStep.deadline || waitingChain.deadline || waitingStep.minutes ? (
                  <View style={styles.heroMeta}>
                    <DeadlineLabel
                      deadline={waitingStep.deadline ?? waitingChain.deadline}
                      prefix={waitingStep.deadline ? 'Step due' : 'Chain due'}
                    />
                    <TimerTag minutes={waitingStep.minutes} tone="assigned" />
                  </View>
                ) : null}
                <View style={styles.heroMeter}>
                  <ProgressLine progress={chainProgress(waitingChain)} height={4} />
                  <View style={styles.meterRow}>
                    <AppText variant="base" tone="faint">
                      {chainTasksDone(waitingChain)} of {waitingChain.tasks.length} steps done
                    </AppText>
                    <AppText variant="base" tone="faint">
                      Ready
                    </AppText>
                  </View>
                </View>
                <Button
                  label="Start this chain"
                  onPress={() => {
                    haptics.soft();
                    actions.setActiveChain(waitingChain.id);
                    router.push('/focus');
                  }}
                  right={`${waitingStep.minutes ?? settings.lastDuration} min`}
                  style={styles.heroButton}
                />
                <View style={styles.heroFoot}>
                  <AppText variant="base" tone="faint">
                    One step shows at a time.
                  </AppText>
                  <TextButton
                    label="Open chain"
                    tone="muted"
                    onPress={() => {
                      haptics.select();
                      router.push(`/chain/${waitingChain.id}`);
                    }}
                  />
                </View>
              </>
            ) : goal.met ? (
              <>
                <StatusChip icon="check" label="THE DAY IS KEPT" tone="success" />
                <AppText variant="displaySmall" style={styles.heroTitle}>
                  That is enough.
                </AppText>
                <AppText variant="body" tone="muted" style={styles.keptCopy}>
                  {goal.minutes} focused minutes today.{' '}
                  {streak > 1
                    ? `The ${streak} day chain is safe.`
                    : 'The streak is safe.'}{' '}
                  Anything more is a gift.
                </AppText>
                <View style={styles.heroMeter}>
                  <ProgressLine progress={goal.progress} height={4} tone="success" />
                  <View style={styles.meterRow}>
                    <AppText variant="base" tone="faint">
                      {goal.minutes} min today
                    </AppText>
                    <AppText variant="base" tone="faint">
                      {goal.goalMinutes} min goal
                    </AppText>
                  </View>
                </View>
                <Button label="Add one thing" onPress={addThing} style={styles.heroButton} />
                <View style={styles.heroFoot}>
                  <AppText variant="base" tone="faint">
                    Or leave it here for today.
                  </AppText>
                  <TextButton
                    label="See streak"
                    onPress={() => {
                      haptics.select();
                      router.navigate('/streak');
                    }}
                  />
                </View>
              </>
            ) : (
              <>
                <StatusChip icon="sparkles" label="START HERE" />
                <AppText variant="displaySmall" style={styles.heroTitle}>
                  What is the one thing?
                </AppText>
                <AppText variant="body" tone="muted" style={styles.emptyCopy}>
                  You&apos;ve doomscrolled enough. Time to doomSTREAK your tasks.
                </AppText>
                <AppText variant="base" tone="faint" style={styles.emptyHint}>
                  Streak holds it in view, times a quiet session, and counts the day.
                </AppText>
                <Button
                  label="Name your first thing"
                  onPress={addThing}
                  style={styles.heroButton}
                />
                <View style={styles.heroFoot}>
                  <AppText variant="base" tone="faint">
                    One thing. One session. One day.
                  </AppText>
                  <TextButton label="Build a chain" onPress={newChain} />
                </View>
              </>
            )}
          </Card>
        </FadeUp>

        {upNext.length > 0 ? (
          <FadeUp delay={110}>
            <SectionHead
              title="Up next"
              right={
                <AppText variant="base" tone="faint" numberOfLines={1} style={styles.headRight}>
                  {chain ? chain.title : 'Small steps'}
                </AppText>
              }
            />
            <Card padded={false}>
              {upNext.map((item, index) => (
                <PressableScale
                  key={item.id}
                  onPress={() => {
                    haptics.select();
                    if (chain) {
                      router.push(`/chain/${chain.id}`);
                    } else if (quick) {
                      actions.toggleStep(quick.id, item.id);
                      haptics.light();
                    }
                  }}
                  accessibilityRole={chain ? 'button' : 'checkbox'}
                  accessibilityLabel={item.title}
                  accessibilityState={chain ? undefined : { checked: false }}
                  style={[
                    styles.listRow,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.border,
                    },
                  ]}
                  pressedStyle={styles.pressed}
                  scaleTo={0.99}
                >
                  <View style={[styles.indexBadge, { borderColor: colors.borderStrong }]}>
                    <AppText variant="base" tone="faint">
                      {item.index}
                    </AppText>
                  </View>
                  <View style={styles.listText}>
                    <AppText variant="baseStrong" numberOfLines={2}>
                      {item.title}
                    </AppText>
                    {item.deadline || item.minutes ? (
                      <View style={styles.listMeta}>
                        <DeadlineLabel deadline={item.deadline} />
                        <TimerTag
                          minutes={item.minutes}
                          tone={chain ? 'assigned' : 'quiet'}
                        />
                      </View>
                    ) : null}
                  </View>
                  {chain ? (
                    <Icon name="chevronRight" size={15} color={colors.faint} />
                  ) : (
                    <View style={[styles.stepCheck, { borderColor: colors.borderStrong }]} />
                  )}
                </PressableScale>
              ))}
            </Card>
          </FadeUp>
        ) : null}

        {waitingRest.length > 0 ? (
          <FadeUp delay={110}>
            <SectionHead title="Waiting chains" />
            <Card padded={false}>
              {waitingRest.map((item, index) => {
                const next = nextChainTask(item);
                return (
                  <PressableScale
                    key={item.id}
                    onPress={() => {
                      haptics.select();
                      router.push(`/chain/${item.id}`);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${item.title}`}
                    style={[
                      styles.listRow,
                      index > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.border,
                      },
                    ]}
                    pressedStyle={styles.pressed}
                    scaleTo={0.99}
                  >
                    <View style={[styles.indexBadge, { borderColor: colors.borderStrong }]}>
                      <Icon name="chain" size={13} color={colors.accent} />
                    </View>
                    <View style={styles.listText}>
                      <AppText variant="baseStrong" numberOfLines={1}>
                        {item.title}
                      </AppText>
                      <AppText variant="base" tone="faint" numberOfLines={1}>
                        {next ? `Next: ${next.title}` : 'All steps done'}
                      </AppText>
                    </View>
                    <AppText variant="base" tone="faint">
                      {chainTasksDone(item)}/{item.tasks.length}
                    </AppText>
                  </PressableScale>
                );
              })}
            </Card>
          </FadeUp>
        ) : null}

        {otherTasks.length > 0 ? (
          <FadeUp delay={130}>
            <SectionHead title="Also open" />
            <Card padded={false}>
              {otherTasks.map((item, index) => (
                <PressableScale
                  key={item.id}
                  onPress={() => {
                    haptics.select();
                    actions.setFocusTask(item.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Focus ${item.title}`}
                  style={[
                    styles.listRow,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.border,
                    },
                  ]}
                  pressedStyle={styles.pressed}
                  scaleTo={0.99}
                >
                  <View style={[styles.indexBadge, { borderColor: colors.borderStrong }]}>
                    <Icon name="target" size={13} color={colors.faint} />
                  </View>
                  <View style={styles.listText}>
                    <AppText variant="baseStrong" numberOfLines={1}>
                      {item.title}
                    </AppText>
                    <AppText variant="base" tone="faint">
                      {item.steps.length === 0
                        ? 'No steps'
                        : `${item.steps.length} small steps`}
                    </AppText>
                  </View>
                  <TextButton
                    label="Focus"
                    tone="muted"
                    onPress={() => {
                      haptics.select();
                      actions.setFocusTask(item.id);
                    }}
                  />
                </PressableScale>
              ))}
            </Card>
          </FadeUp>
        ) : null}

        <FadeUp delay={150}>
          <SectionHead
            title="This week"
            right={
              <TextButton
                label="See streak"
                onPress={() => {
                  haptics.select();
                  router.navigate('/streak');
                }}
              />
            }
          />
          <Card>
            <View style={styles.weekRow}>
              {week.map((day, index) => {
                const future = todayIndex >= 0 && index > todayIndex;
                return (
                  <View key={day.ms} style={styles.day}>
                    <AppText
                      variant="base"
                      tone={day.isToday ? 'strong' : 'faint'}
                      style={styles.dayInitial}
                    >
                      {day.initial}
                    </AppText>
                    <View
                      style={[
                        styles.dayMark,
                        {
                          borderColor: day.met
                            ? colors.accent
                            : day.partial
                              ? colors.accent
                              : future
                                ? colors.border
                                : colors.borderStrong,
                          backgroundColor: day.met
                            ? colors.accent
                            : day.partial
                              ? colors.accentSoft
                              : 'transparent',
                        },
                      ]}
                    >
                      {day.met ? (
                        <Icon name="check" size={13} color={colors.onAccent} strokeWidth={2.2} />
                      ) : day.partial ? (
                        <View style={[styles.partialDot, { backgroundColor: colors.accent }]} />
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </View>
            <View style={[styles.weekFoot, { borderTopColor: colors.border }]}>
              <AppText variant="base" tone="faint">
                {summary.days} of 7 days kept
              </AppText>
              <AppText variant="base" tone="faint">
                {formatWeekTotal(summary.seconds)} focused
              </AppText>
            </View>
          </Card>
        </FadeUp>

        {finished.length > 0 ? (
          <FadeUp delay={170}>
            <SectionHead
              title="Finished today"
              right={
                <AppText variant="base" tone="faint">
                  {finished.length}
                </AppText>
              }
            />
            <Card padded={false}>
              {finished.slice(0, 4).map((item, index) => (
                <View
                  key={item.id}
                  style={[
                    styles.finishedRow,
                    index > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.border,
                    },
                  ]}
                >
                  <View style={[styles.doneBadge, { backgroundColor: colors.accentSoft }]}>
                    <Icon name="check" size={12} color={colors.accent} strokeWidth={2} />
                  </View>
                  <View style={styles.listText}>
                    <AppText variant="baseStrong" numberOfLines={1}>
                      {item.title}
                    </AppText>
                    {item.chainTitle ? (
                      <AppText variant="base" tone="faint" numberOfLines={1}>
                        {item.chainTitle}
                      </AppText>
                    ) : null}
                  </View>
                  <AppText variant="base" tone="faint">
                    {formatTimestampTime(item.completedAt)}
                  </AppText>
                </View>
              ))}
            </Card>
          </FadeUp>
        ) : null}

        <View style={styles.links}>
          <PressableScale
            onPress={addThing}
            accessibilityRole="button"
            accessibilityLabel="Add a thing"
            style={[
              styles.linkChip,
              { backgroundColor: colors.node, borderColor: colors.borderStrong },
            ]}
            pressedStyle={styles.pressed}
            scaleTo={0.97}
          >
            <Icon name="plus" size={15} color={colors.accent} />
            <AppText variant="link" tone="strong">
              Add a thing
            </AppText>
          </PressableScale>
          <PressableScale
            onPress={newChain}
            accessibilityRole="button"
            accessibilityLabel="New chain"
            style={[
              styles.linkChip,
              { backgroundColor: colors.node, borderColor: colors.borderStrong },
            ]}
            pressedStyle={styles.pressed}
            scaleTo={0.97}
          >
            <Icon name="chain" size={15} color={colors.accent} />
            <AppText variant="link" tone="strong">
              New chain
            </AppText>
          </PressableScale>
        </View>
      </Screen>

      <TaskPickerSheet
        visible={pickerOpen}
        tasks={activeTasks(state.tasks)}
        selectedId={quick?.id ?? null}
        onSelect={(task) => {
          actions.setFocusTask(task.id);
          setPickerOpen(false);
          haptics.select();
        }}
        onAdd={() => {
          setPickerOpen(false);
          addThing();
        }}
        onClose={() => setPickerOpen(false)}
      />
    </>
  );
}

function StatusChip({
  icon,
  label,
  tone = 'accent',
}: {
  icon: IconName;
  label: string;
  tone?: 'accent' | 'success';
}) {
  const { colors } = useTheme();

  return (
    <View style={[styles.statusChip, { backgroundColor: colors.accentSoft }]}>
      <Icon name={icon} size={12} color={colors.accent} strokeWidth={2} />
      <AppText variant="eyebrow" tone={tone}>
        {label}
      </AppText>
    </View>
  );
}

function SectionHead({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.sectionHead}>
      <AppText variant="section">{title}</AppText>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
    minHeight: 36,
  },
  date: {
    flexShrink: 1,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 36,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 12,
  },
  greeting: {
    marginTop: 18,
  },
  subtitle: {
    marginTop: 8,
    maxWidth: 400,
  },
  hero: {
    marginTop: 24,
    padding: 24,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 28,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  heroTitle: {
    marginTop: 18,
    maxWidth: 440,
  },
  chainName: {
    marginTop: 8,
  },
  quickMeta: {
    marginTop: 8,
  },
  heroMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    minHeight: 26,
  },
  heroMeter: {
    marginTop: 20,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  heroButton: {
    marginTop: 22,
  },
  heroFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 6,
    minHeight: 40,
  },
  footActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  keptCopy: {
    marginTop: 10,
    maxWidth: 420,
  },
  emptyCopy: {
    marginTop: 10,
    maxWidth: 420,
  },
  emptyHint: {
    marginTop: 8,
    maxWidth: 420,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 32,
    marginBottom: 10,
    minHeight: 32,
  },
  headRight: {
    flexShrink: 1,
    maxWidth: 190,
    textAlign: 'right',
  },
  listRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  indexBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
  },
  listText: {
    flex: 1,
    gap: 4,
  },
  listMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  day: {
    width: 38,
    alignItems: 'center',
    gap: 8,
  },
  dayInitial: {
    textAlign: 'center',
  },
  dayMark: {
    width: 34,
    height: 34,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  partialDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  weekFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  finishedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  doneBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 30,
  },
  linkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 42,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 15,
  },
  pressed: {
    opacity: 0.6,
  },
});
