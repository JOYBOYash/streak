import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { FadeUp } from '@/components/FadeUp';
import { Icon } from '@/components/Icon';
import { ListGroup, ListRow } from '@/components/List';
import { PressableScale } from '@/components/PressableScale';
import { ProgressLine, SegmentedProgress } from '@/components/ProgressLine';
import { Screen } from '@/components/Screen';
import { formatShortDate } from '@/lib/date';
import { formatWeekTotal } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import { levelFor } from '@/lib/levels';
import {
  activeChain as selectActiveChain,
  activityWeeks,
  chainTasksDone,
  completedChains,
  longestStreak,
  nextChainTask,
  openChains,
  practiceStreak,
  todayGoal,
  totalCompletedChains,
  totalFocusSeconds,
  weekSummary,
  type ActivityDay,
} from '@/lib/selectors';
import { useStore } from '@/store';
import type { Chain } from '@/store/types';
import { useTheme } from '@/theme';
import type { AppColors } from '@/theme/tokens';

export default function StreakScreen() {
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();

  const goalMinutes = state.settings.dailyGoalMinutes;
  const streak = practiceStreak(state.sessions, goalMinutes);
  const best = longestStreak(state.sessions, goalMinutes);
  const goal = todayGoal(state.sessions, goalMinutes);
  const activity = activityWeeks(state.sessions, goalMinutes);
  const summary = weekSummary(state.sessions, goalMinutes);
  const total = totalFocusSeconds(state.sessions);
  const level = levelFor(total);
  const cleared = totalCompletedChains(state.chains);
  const active = selectActiveChain(state);
  const open = openChains(state.chains);
  const waiting = open.filter((chain) => chain.id !== active?.id);
  const completed = completedChains(state.chains);

  function openChain(chain: Chain) {
    haptics.select();
    router.push(`/chain/${chain.id}`);
  }

  function newChain() {
    haptics.soft();
    router.push('/chain/edit');
  }

  function runAgain(chain: Chain) {
    haptics.success();
    actions.repeatChain(chain.id, true);
    router.push(`/chain/${chain.id}`);
  }

  return (
    <Screen bottomPadding={112}>
      <FadeUp>
        <AppText variant="pageTitle" style={styles.pageTitle}>
          Streak
        </AppText>
      </FadeUp>

      <FadeUp delay={60}>
        <Card style={styles.hero} depth="hero">
          <View style={styles.heroTop}>
            <AppText variant="eyebrow" tone="faint">
              CURRENT STREAK
            </AppText>
            <AppText variant="base" tone="faint">
              Best {best}
            </AppText>
          </View>

          <View style={styles.streakRow}>
            <AppText variant="streak">{streak}</AppText>
            <AppText variant="body" tone="muted" style={styles.streakWords}>
              {streak === 1 ? 'day kept' : 'days kept'}
            </AppText>
          </View>

          <View style={styles.heroMeter}>
            <ProgressLine
              progress={goal.progress}
              height={4}
              tone={goal.met ? 'strong' : 'accent'}
            />
            <View style={styles.meterRow}>
              <AppText variant="base" tone="faint">
                {goal.minutes} of {goal.goalMinutes} min today
              </AppText>
              <AppText variant="baseStrong" tone={goal.met ? 'strong' : 'muted'}>
                {goal.met ? 'Done' : `${goal.remainingMinutes} min left`}
              </AppText>
            </View>
          </View>
        </Card>
      </FadeUp>

      <FadeUp delay={100}>
        <View style={styles.sectionHead}>
          <AppText variant="eyebrow" tone="faint">
            ACTIVITY
          </AppText>
          <AppText variant="base" tone="faint">
            Last 12 weeks
          </AppText>
        </View>
        <Card style={styles.activityCard}>
          <View style={styles.heatGrid}>
            {WEEKDAY_LABELS.map((label, row) => (
              <View key={`row-${row}`} style={styles.heatRow}>
                <AppText variant="base" tone="faint" style={styles.heatLabel}>
                  {label}
                </AppText>
                {activity.map((week, column) => {
                  const day = week[row];
                  return (
                    <View
                      key={`${column}-${row}`}
                      style={[
                        styles.heatSlot,
                        { borderColor: day.isToday ? colors.strong : 'transparent' },
                      ]}
                    >
                      <View style={[styles.heatCell, heatCellStyle(day, colors)]} />
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
          <View style={[styles.weekFoot, { borderTopColor: colors.border }]}>
            <AppText variant="base" tone="faint">
              {summary.days} of 7 days this week
            </AppText>
            <AppText variant="base" tone="faint">
              {formatWeekTotal(summary.seconds)} focused
            </AppText>
          </View>
        </Card>
      </FadeUp>

      <FadeUp delay={130}>
        <View style={styles.tileGrid}>
          <StatTile label="Best" value={String(best)} caption={best === 1 ? 'day' : 'days'} />
          <StatTile label="Focus" value={formatWeekTotal(total)} caption="all time" />
          <StatTile label="Chains" value={String(cleared)} caption="completed" />
          <StatTile
            label="Goal"
            value={`${Math.round(goal.progress * 100)}%`}
            caption="today"
            progress={goal.progress}
          />
        </View>
      </FadeUp>

      <FadeUp delay={160}>
        <View style={styles.sectionHead}>
          <AppText variant="eyebrow" tone="faint">
            CHAINS
          </AppText>
          {open.length > 0 ? (
            <TextButton label="New" onPress={newChain} />
          ) : null}
        </View>

        {active ? (
          <ChainCard chain={active} active onPress={() => openChain(active)} />
        ) : null}

        {waiting.length > 0 ? (
          <ListGroup style={styles.chainList}>
            {waiting.map((chain, index) => {
              const next = nextChainTask(chain);
              return (
                <ListRow
                  key={chain.id}
                  icon="chain"
                  label={chain.title}
                  detail={next ? `Next: ${next.title}` : 'All steps done'}
                  value={`${chainTasksDone(chain)}/${chain.tasks.length}`}
                  onPress={() => openChain(chain)}
                  showChevron
                  last={index === waiting.length - 1}
                />
              );
            })}
          </ListGroup>
        ) : null}

        {open.length === 0 ? (
          <Card style={styles.emptyCard}>
            <AppText variant="taskTitleSmall">No chains yet.</AppText>
            <Button label="New chain" onPress={newChain} style={styles.emptyButton} />
          </Card>
        ) : null}
      </FadeUp>

      <FadeUp delay={190}>
        <View style={styles.sectionHead}>
          <AppText variant="eyebrow" tone="faint">
            LEVEL {level.number}
          </AppText>
        </View>
        <Card>
          <AppText variant="taskTitleSmall">{level.name}</AppText>
          <View style={styles.levelMeter}>
            <ProgressLine progress={level.progress} height={4} />
          </View>
          <AppText variant="base" tone="faint" style={styles.levelCopy}>
            {level.nextName
              ? `${level.remainingMinutes} min to ${level.nextName}`
              : 'Top level reached'}
          </AppText>
        </Card>
      </FadeUp>

      {completed.length > 0 ? (
        <FadeUp delay={220}>
          <View style={styles.sectionHead}>
            <AppText variant="eyebrow" tone="faint">
              FINISHED
            </AppText>
          </View>
          <ListGroup>
            {completed.slice(0, 6).map((chain, index) => {
              const count = chain.completedCount ?? 1;
              return (
                <View
                  key={chain.id}
                  style={[
                    styles.completedRow,
                    index < Math.min(completed.length, 6) - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.border,
                    },
                  ]}
                >
                  <PressableScale
                    onPress={() => openChain(chain)}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${chain.title}`}
                    style={styles.completedMain}
                    pressedStyle={styles.pressed}
                    scaleTo={0.995}
                  >
                    <View style={styles.completedText}>
                      <AppText variant="body" tone="strong" numberOfLines={1}>
                        {chain.title}
                      </AppText>
                      <AppText variant="base" tone="faint" numberOfLines={1}>
                        {chain.tasks.length} {chain.tasks.length === 1 ? 'step' : 'steps'}
                        {count > 1 ? ` · ${count}×` : ''}
                        {chain.completedAt ? ` · ${formatShortDate(chain.completedAt)}` : ''}
                      </AppText>
                    </View>
                  </PressableScale>

                  <PressableScale
                    onPress={() => runAgain(chain)}
                    accessibilityRole="button"
                    accessibilityLabel={`Run ${chain.title} again`}
                    style={styles.replay}
                    pressedStyle={styles.pressed}
                    scaleTo={0.95}
                  >
                    <Icon
                      name="repeat"
                      size={14}
                      color={colors.muted}
                      strokeWidth={1.9}
                    />
                  </PressableScale>
                </View>
              );
            })}
          </ListGroup>
        </FadeUp>
      ) : null}
    </Screen>
  );
}

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

function heatCellStyle(day: ActivityDay, colors: AppColors) {
  if (day.future) {
    return { backgroundColor: colors.tile, opacity: 0.4 };
  }
  if (day.seconds <= 0) {
    return { backgroundColor: colors.tile };
  }
  if (day.met) {
    return { backgroundColor: colors.strong };
  }
  const opacity = day.ratio < 0.34 ? 0.24 : day.ratio < 0.67 ? 0.48 : 0.72;
  return { backgroundColor: colors.strong, opacity };
}

function StatTile({
  label,
  value,
  caption,
  progress,
}: {
  label: string;
  value: string;
  caption: string;
  progress?: number;
}) {
  return (
    <Card style={styles.tile} depth="raised">
      <AppText variant="eyebrow" tone="faint">
        {label.toUpperCase()}
      </AppText>
      <AppText variant="stat" style={styles.tileValue} numberOfLines={1}>
        {value}
      </AppText>
      {progress !== undefined ? (
        <View style={styles.tileBar}>
          <ProgressLine progress={progress} height={3} />
        </View>
      ) : null}
      <AppText variant="base" tone="faint">
        {caption}
      </AppText>
    </Card>
  );
}

function ChainCard({
  chain,
  active = false,
  onPress,
}: {
  chain: Chain;
  active?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const next = nextChainTask(chain);
  const done = chainTasksDone(chain);

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${chain.title}`}
      pressedStyle={styles.pressed}
      scaleTo={0.985}
    >
      <Card style={styles.chainCard} depth="raised">
        <View style={styles.chainTop}>
          <AppText variant="eyebrow" tone="faint">
            {active ? 'ACTIVE' : 'CHAIN'}
          </AppText>
          <Icon name="chevronRight" size={16} color={colors.faint} />
        </View>

        <AppText variant="taskTitleSmall" style={styles.chainTitle} numberOfLines={2}>
          {chain.title}
        </AppText>
        {next ? (
          <AppText variant="base" tone="muted" numberOfLines={1} style={styles.chainNext}>
            Next: {next.title}
          </AppText>
        ) : null}

        <View style={styles.chainMeter}>
          <SegmentedProgress
            total={chain.tasks.length}
            done={done}
            current={
              next ? chain.tasks.findIndex((task) => task.id === next.id) : null
            }
            height={4}
          />
        </View>
        <View style={styles.chainFoot}>
          <AppText variant="base" tone="faint">
            {done}/{chain.tasks.length} steps
          </AppText>
          <DeadlineLabel deadline={chain.deadline} />
        </View>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pageTitle: {
    marginTop: 4,
    marginBottom: 4,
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
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginTop: 10,
  },
  streakWords: {
    paddingBottom: 10,
  },
  heroMeter: {
    marginTop: 16,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 26,
    marginBottom: 8,
    paddingHorizontal: 4,
    minHeight: 28,
  },
  activityCard: {
    padding: 18,
  },
  heatGrid: {
    gap: 5,
  },
  heatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heatLabel: {
    width: 12,
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
  heatSlot: {
    flex: 1,
    aspectRatio: 1,
    borderWidth: 1.5,
    borderRadius: 6,
    padding: 2,
  },
  heatCell: {
    flex: 1,
    borderRadius: 3,
  },
  weekFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 22,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    minWidth: 140,
    minHeight: 122,
    padding: 16,
    justifyContent: 'space-between',
  },
  tileValue: {
    marginTop: 6,
    marginBottom: 4,
  },
  tileBar: {
    marginBottom: 6,
  },
  chainCard: {
    marginBottom: 10,
  },
  chainList: {
    marginBottom: 4,
  },
  chainTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  chainTitle: {
    marginTop: 8,
  },
  chainNext: {
    marginTop: 4,
  },
  chainMeter: {
    marginTop: 14,
  },
  chainFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  emptyCard: {
    padding: 22,
  },
  emptyButton: {
    marginTop: 16,
  },
  levelMeter: {
    marginTop: 12,
  },
  levelCopy: {
    marginTop: 8,
  },
  completedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 56,
    paddingLeft: 16,
    paddingRight: 8,
  },
  completedMain: {
    flex: 1,
    minHeight: 54,
    justifyContent: 'center',
  },
  completedText: {
    gap: 1,
  },
  replay: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
