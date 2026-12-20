import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { FadeUp } from '@/components/FadeUp';
import { HeroMotif } from '@/components/HeroMotif';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { ProgressLine } from '@/components/ProgressLine';
import { Screen } from '@/components/Screen';
import { TimerTag } from '@/components/TimerTag';
import { formatShortDate, formatWeekRange } from '@/lib/date';
import { formatWeekTotal } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import { levelFor } from '@/lib/levels';
import {
  activeChain as selectActiveChain,
  chainProgress,
  chainTasksDone,
  completedChains,
  completedToday,
  longestStreak,
  nextChainTask,
  openChains,
  practiceStreak,
  todayGoal,
  totalCompletedChains,
  totalFocusSeconds,
  weekChart,
  weekSummary,
} from '@/lib/selectors';
import { useStore } from '@/store';
import type { Chain } from '@/store/types';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';

export default function StreakScreen() {
  const { state } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();

  const goalMinutes = state.settings.dailyGoalMinutes;
  const streak = practiceStreak(state.sessions, goalMinutes);
  const best = longestStreak(state.sessions, goalMinutes);
  const goal = todayGoal(state.sessions, goalMinutes);
  const week = weekChart(state.sessions, goalMinutes);
  const summary = weekSummary(state.sessions, goalMinutes);
  const total = totalFocusSeconds(state.sessions);
  const level = levelFor(total);
  const doneToday = completedToday(state);
  const cleared = totalCompletedChains(state.chains);
  const active = selectActiveChain(state);
  const open = openChains(state.chains);
  const waiting = open.filter((chain) => chain.id !== active?.id);
  const completed = completedChains(state.chains);
  const todayIndex = week.findIndex((day) => day.isToday);

  function openChain(chain: Chain) {
    haptics.select();
    router.push(`/chain/${chain.id}`);
  }

  const heroCopy =
    streak === 0
      ? `Today starts the chain. ${goal.goalMinutes} focused minutes is enough.`
      : goal.met
        ? `Today is kept. ${goal.minutes} focused minutes so far.`
        : `${goal.remainingMinutes} min to keep today. One short session does it.`;

  return (
    <Screen bottomPadding={124}>
      <FadeUp>
        <AppText variant="pageTitle" style={styles.pageTitle}>
          Streak
        </AppText>
        <AppText variant="body" tone="muted" style={styles.subtitle}>
          Focused minutes keep it alive.
        </AppText>
      </FadeUp>

      <FadeUp delay={60}>
        <Card
          style={styles.hero}
          depth="hero"
          decor={<HeroMotif muted={streak === 0} />}
        >
          <View style={styles.heroTop}>
            <AppText variant="eyebrow" tone="accent">
              CURRENT STREAK
            </AppText>
            <View style={[styles.bestPill, { backgroundColor: colors.tile }]}>
              <Icon name="flame" size={13} color={colors.accent} />
              <AppText variant="base" tone="faint">
                Best {best}
              </AppText>
            </View>
          </View>

          <View style={styles.streakRow}>
            <AppText variant="streak">{streak}</AppText>
            <View style={styles.streakWords}>
              <AppText variant="taskTitleSmall">
                {streak === 1 ? 'day kept' : 'days kept'}
              </AppText>
              <AppText variant="base" tone="faint">
                One day at a time.
              </AppText>
            </View>
          </View>

          <AppText variant="body" tone="muted" style={styles.heroCopy}>
            {heroCopy}
          </AppText>

          <View style={styles.heroMeter}>
            <ProgressLine
              progress={goal.progress}
              height={4}
              tone={goal.met ? 'success' : 'accent'}
            />
            <View style={styles.meterRow}>
              <AppText variant="base" tone="faint">
                {goal.minutes} of {goal.goalMinutes} min today
              </AppText>
              <AppText variant="baseStrong" tone={goal.met ? 'success' : 'muted'}>
                {goal.met ? 'Goal kept' : `${goal.remainingMinutes} min left`}
              </AppText>
            </View>
          </View>
        </Card>
      </FadeUp>

      <FadeUp delay={100}>
        <View style={styles.sectionHead}>
          <AppText variant="section">This week</AppText>
          <AppText variant="base" tone="faint">
            {formatWeekRange()}
          </AppText>
        </View>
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
                      <Icon name="check" size={14} color={colors.onAccent} strokeWidth={2.2} />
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

      <FadeUp delay={140}>
        <View style={styles.sectionHead}>
          <AppText variant="section">Chains</AppText>
          <TextButton
            label="New chain"
            onPress={() => {
              haptics.select();
              router.push('/chain/edit');
            }}
          />
        </View>

        {active ? (
          <ChainCard chain={active} active onPress={() => openChain(active)} />
        ) : null}

        {waiting.map((chain) => (
          <ChainCard key={chain.id} chain={chain} onPress={() => openChain(chain)} />
        ))}

        {open.length === 0 ? (
          <Card style={styles.emptyCard}>
            <AppText variant="taskTitleSmall">No chains yet.</AppText>
            <AppText variant="base" tone="muted" style={styles.emptyCopy}>
              A chain is a few things, in order. One step shows at a time, and the day moves
              when you begin.
            </AppText>
            <Button
              label="Build a chain"
              onPress={() => {
                haptics.soft();
                router.push('/chain/edit');
              }}
              style={styles.emptyButton}
            />
          </Card>
        ) : null}
      </FadeUp>

      <FadeUp delay={180}>
        <Card style={styles.levelCard} depth="raised">
          <View style={styles.levelTop}>
            <AppText variant="section">Level {level.number}</AppText>
            <AppText variant="base" tone="faint">
              {formatWeekTotal(total)} focused
            </AppText>
          </View>
          <AppText variant="stat" style={styles.levelName}>
            {level.name}
          </AppText>
          <View style={styles.levelMeter}>
            <ProgressLine progress={level.progress} height={4} />
          </View>
          <AppText variant="base" tone="faint" style={styles.levelCopy}>
            {level.nextName
              ? `${level.remainingMinutes} min to ${level.nextName}`
              : 'The top level. Keep the pace.'}
          </AppText>

          <View style={[styles.statRow, { borderTopColor: colors.border }]}>
            <Stat value={cleared} label="chains cleared" />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Stat value={doneToday} label="done today" />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Stat value={best} label="best streak" />
          </View>
        </Card>
      </FadeUp>

      {completed.length > 0 ? (
        <FadeUp delay={220}>
          <View style={styles.sectionHead}>
            <AppText variant="section">Completed</AppText>
            <AppText variant="base" tone="faint">
              {completed.length}
            </AppText>
          </View>
          <Card padded={false}>
            {completed.slice(0, 4).map((chain, index) => (
              <PressableScale
                key={chain.id}
                onPress={() => openChain(chain)}
                accessibilityRole="button"
                accessibilityLabel={`Open ${chain.title}`}
                style={[
                  styles.completedRow,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                ]}
                pressedStyle={styles.pressed}
                scaleTo={0.99}
              >
                <View style={[styles.doneBadge, { backgroundColor: colors.accentSoft }]}>
                  <Icon name="check" size={12} color={colors.accent} strokeWidth={2} />
                </View>
                <View style={styles.completedText}>
                  <AppText variant="baseStrong" numberOfLines={1}>
                    {chain.title}
                  </AppText>
                  <AppText variant="base" tone="faint">
                    {chain.tasks.length} steps
                  </AppText>
                </View>
                <AppText variant="base" tone="faint">
                  {chain.completedAt ? formatShortDate(chain.completedAt) : ''}
                </AppText>
              </PressableScale>
            ))}
          </Card>
        </FadeUp>
      ) : null}
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="stat">{value}</AppText>
      <AppText variant="base" tone="faint" style={styles.statLabel}>
        {label}
      </AppText>
    </View>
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
      <Card
        style={[
          styles.chainCard,
          active && { backgroundColor: colors.selected, borderColor: colors.accent },
        ]}
        depth={active ? 'raised' : 'card'}
      >
        <View style={styles.chainTop}>
          <View style={styles.chainStatus}>
            <View
              style={[
                styles.chainDot,
                { backgroundColor: active ? colors.accent : colors.borderStrong },
              ]}
            />
            <AppText variant="eyebrow" tone={active ? 'accent' : 'faint'}>
              {active ? 'ACTIVE CHAIN' : 'WAITING'}
            </AppText>
          </View>
          <Icon name="chevronRight" size={16} color={active ? colors.accent : colors.faint} />
        </View>

        <AppText variant="taskTitleSmall" style={styles.chainTitle} numberOfLines={2}>
          {chain.title}
        </AppText>
        {next ? (
          <View style={styles.chainNextRow}>
            <AppText variant="base" tone="muted" numberOfLines={1} style={styles.chainNext}>
              Next: {next.title}
            </AppText>
            <TimerTag minutes={next.minutes} tone={active ? 'assigned' : 'quiet'} />
          </View>
        ) : null}

        <View style={styles.chainMeter}>
          <ProgressLine progress={chainProgress(chain)} height={4} />
        </View>
        <View style={styles.chainFoot}>
          <AppText variant="base" tone="faint">
            {done} of {chain.tasks.length} steps done
          </AppText>
          <DeadlineLabel deadline={chain.deadline} />
        </View>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pageTitle: {
    marginTop: 6,
  },
  subtitle: {
    marginTop: 5,
  },
  hero: {
    marginTop: 22,
    padding: 24,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  bestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    ...squircle(999),
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
    marginTop: 14,
  },
  streakWords: {
    gap: 2,
    paddingBottom: 6,
  },
  heroCopy: {
    marginTop: 14,
    maxWidth: 420,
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
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 32,
    marginBottom: 10,
    minHeight: 32,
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
    width: 36,
    height: 36,
    borderRadius: 13,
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
  chainCard: {
    marginBottom: 10,
  },
  chainTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  chainStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  chainDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  chainTitle: {
    marginTop: 12,
  },
  chainNextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 5,
  },
  chainNext: {
    flex: 1,
  },
  chainMeter: {
    marginTop: 16,
  },
  chainFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 9,
  },
  emptyCard: {
    padding: 22,
  },
  emptyCopy: {
    marginTop: 8,
    maxWidth: 380,
  },
  emptyButton: {
    marginTop: 18,
  },
  levelCard: {
    marginTop: 32,
  },
  levelTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  levelName: {
    marginTop: 12,
  },
  levelMeter: {
    marginTop: 12,
  },
  levelCopy: {
    marginTop: 8,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginTop: 20,
    paddingTop: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statLabel: {
    textAlign: 'center',
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    marginVertical: 3,
  },
  completedRow: {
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
  completedText: {
    flex: 1,
    gap: 1,
  },
  pressed: {
    opacity: 0.6,
  },
});
