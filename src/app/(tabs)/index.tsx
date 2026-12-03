import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button, TextButton } from '@/components/Button';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { Icon } from '@/components/Icon';
import { ProgressLine } from '@/components/ProgressLine';
import { Screen } from '@/components/Screen';
import { TaskPickerSheet } from '@/components/TaskPickerSheet';
import { Wordmark } from '@/components/Wordmark';
import { formatHeaderDate, formatTimestampTime } from '@/lib/date';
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
} from '@/lib/selectors';
import { useStore } from '@/store';
import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';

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
  const finished = finishedToday(state);
  const waitingChains = openChains(state.chains).filter((item) => item.id !== chain?.id);
  const stepIndex = chain && step ? chain.tasks.findIndex((item) => item.id === step.id) : 0;

  function beginFocus() {
    haptics.soft();
    router.push('/focus');
  }

  function markDone() {
    if (!quick) return;
    actions.toggleTaskDone(quick.id);
    haptics.success();
  }

  return (
    <>
      <Screen bottomPadding={28}>
        <View style={styles.topRow}>
          <Wordmark size={20} />
        </View>

        <AppText variant="pageTitle" style={styles.pageTitle}>
          Today
        </AppText>
        <AppText variant="base" tone="muted" style={styles.date}>
          {formatHeaderDate()}
        </AppText>

        <View style={[styles.goalCard, { backgroundColor: colors.node, borderColor: colors.border }]}>
          <View style={styles.goalTop}>
            <View style={styles.streakRow}>
              <Icon name="flame" size={21} color={colors.accent} />
              <AppText variant="stat">{streak}</AppText>
              <AppText variant="base" tone="dim" style={styles.streakLabel}>
                day streak
              </AppText>
            </View>
            <View style={styles.goalRight}>
              <AppText variant="baseStrong" tone={goal.met ? 'success' : 'white'}>
                {goal.met ? 'Goal met' : `${goal.minutes} of ${goal.goalMinutes} min`}
              </AppText>
              <AppText variant="base" tone="faint" style={styles.goalHint}>
                {goal.met ? `${goal.minutes} min today` : `${goal.remainingMinutes} min to go`}
              </AppText>
            </View>
          </View>
          <View style={styles.goalMeter}>
            <ProgressLine
              progress={goal.progress}
              height={3}
              tone={goal.met ? 'success' : 'accent'}
            />
          </View>
        </View>

        <View style={styles.sectionHead}>
          <AppText variant="section">In focus</AppText>
          {quick && !chain ? (
            <TextButton
              label="Change"
              onPress={() => {
                haptics.select();
                setPickerOpen(true);
              }}
            />
          ) : null}
        </View>

        {chain && step ? (
          <View style={[styles.focusCard, { backgroundColor: colors.node, borderColor: colors.border }]}>
            <AppText variant="base" tone="faint">
              Step {stepIndex + 1} of {chain.tasks.length}
            </AppText>
            <AppText variant="pageTitle" style={styles.focusTitle}>
              {step.title}
            </AppText>
            <AppText variant="base" tone="dim" style={styles.chainName}>
              {chain.title}
            </AppText>
            <DeadlineLabel
              deadline={step.deadline ?? chain.deadline}
              prefix={step.deadline ? 'Step due' : 'Chain due'}
              style={styles.deadline}
            />
            <View style={styles.chainMeter}>
              <ProgressLine progress={chainProgress(chain)} height={3} />
            </View>
            <AppText variant="base" tone="faint" style={styles.meterCaption}>
              {chainTasksDone(chain)} of {chain.tasks.length} steps done
            </AppText>

            <Button
              label="Begin focus"
              onPress={beginFocus}
              right={`${settings.lastDuration} min`}
              style={styles.begin}
            />
            <View style={styles.focusActions}>
              <TextButton
                label="Open chain"
                onPress={() => {
                  haptics.select();
                  router.push(`/chain/${chain.id}`);
                }}
              />
            </View>
          </View>
        ) : quick ? (
          <View style={[styles.focusCard, { backgroundColor: colors.node, borderColor: colors.border }]}>
            <AppText variant="base" tone="faint">
              One thing
            </AppText>
            <AppText variant="pageTitle" style={styles.focusTitle}>
              {quick.title}
            </AppText>

            {quick.steps.length > 0 ? (
              <View style={[styles.steps, { borderColor: colors.border }]}>
                {quick.steps.slice(0, 3).map((item, index) => (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      actions.toggleStep(quick.id, item.id);
                      haptics.light();
                    }}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: item.done }}
                    accessibilityLabel={item.title}
                    style={({ pressed }) => [
                      styles.stepRow,
                      index > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.border,
                      },
                      pressed && styles.pressed,
                    ]}
                  >
                    <View
                      style={[
                        styles.check,
                        {
                          borderColor: item.done ? colors.accent : colors.borderStrong,
                          backgroundColor: item.done ? colors.accent : 'transparent',
                        },
                      ]}
                    >
                      {item.done ? (
                        <Icon name="check" size={11} color={colors.white} strokeWidth={2} />
                      ) : null}
                    </View>
                    <AppText
                      variant="base"
                      tone={item.done ? 'faint' : 'text'}
                      numberOfLines={2}
                      style={styles.stepText}
                    >
                      {item.title}
                    </AppText>
                  </Pressable>
                ))}
                {quick.steps.length > 3 ? (
                  <AppText variant="base" tone="faint" style={styles.moreSteps}>
                    {quick.steps.length - 3} more steps
                  </AppText>
                ) : null}
              </View>
            ) : (
              <AppText variant="base" tone="faint" style={styles.noSteps}>
                No steps. Just begin.
              </AppText>
            )}

            <Button
              label="Begin focus"
              onPress={beginFocus}
              right={`${settings.lastDuration} min`}
              style={styles.begin}
            />
            <View style={styles.focusActions}>
              <TextButton
                label="Edit"
                onPress={() => {
                  haptics.select();
                  router.push(`/task/${quick.id}`);
                }}
              />
              <TextButton label="Mark done" tone="muted" onPress={markDone} />
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.node, borderColor: colors.borderStrong },
            ]}
          >
            <AppText variant="section">Nothing in focus.</AppText>
            <AppText variant="base" tone="muted" style={styles.emptyCopy}>
              Add one thing, or lay out a chain of a few.
            </AppText>
            <Button
              label="Add one thing"
              onPress={() => {
                haptics.soft();
                router.push('/task/new');
              }}
              style={styles.emptyButton}
            />
            {waitingChains.length > 0 ? (
              <TextButton
                label="View chains"
                onPress={() => {
                  haptics.select();
                  router.navigate('/streak');
                }}
                style={styles.emptyLink}
              />
            ) : (
              <TextButton
                label="New chain"
                onPress={() => {
                  haptics.select();
                  router.push('/chain/edit');
                }}
                style={styles.emptyLink}
              />
            )}
          </View>
        )}

        {finished.length > 0 ? (
          <View style={styles.finishedSection}>
            <View style={styles.sectionHead}>
              <AppText variant="section">Finished today</AppText>
              <AppText variant="base" tone="faint">
                {finished.length}
              </AppText>
            </View>
            <View style={[styles.finishedList, { borderColor: colors.border }]}>
              {finished.slice(0, 5).map((item, index) => (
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
                  <View style={styles.finishedText}>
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
            </View>
          </View>
        ) : null}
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
          router.push('/task/new');
        }}
        onClose={() => setPickerOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    minHeight: 28,
  },
  pageTitle: {
    marginTop: 26,
  },
  date: {
    marginTop: 3,
  },
  goalCard: {
    marginTop: 24,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 16,
  },
  goalTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  streakLabel: {
    marginLeft: 1,
    marginTop: 4,
  },
  goalRight: {
    alignItems: 'flex-end',
  },
  goalHint: {
    marginTop: 2,
  },
  goalMeter: {
    marginTop: 16,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 30,
    marginBottom: 10,
    minHeight: 32,
  },
  focusCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 18,
  },
  focusTitle: {
    marginTop: 8,
  },
  chainName: {
    marginTop: 6,
  },
  deadline: {
    marginTop: 12,
  },
  chainMeter: {
    marginTop: 18,
  },
  meterCaption: {
    marginTop: 7,
  },
  steps: {
    marginTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  stepRow: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  check: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    flex: 1,
  },
  moreSteps: {
    paddingVertical: 9,
  },
  noSteps: {
    marginTop: 14,
  },
  begin: {
    marginTop: 22,
  },
  focusActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 2,
  },
  emptyCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radii.card,
    padding: 18,
    paddingBottom: 10,
  },
  emptyCopy: {
    marginTop: 8,
    maxWidth: 290,
  },
  emptyButton: {
    marginTop: 20,
  },
  emptyLink: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  finishedSection: {
    marginTop: 30,
  },
  finishedList: {
    borderWidth: 1,
    borderRadius: radii.card,
    paddingHorizontal: 14,
    backgroundColor: 'transparent',
  },
  finishedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 54,
    paddingVertical: 10,
  },
  doneBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishedText: {
    flex: 1,
    gap: 1,
  },
  pressed: {
    opacity: 0.55,
  },
});
