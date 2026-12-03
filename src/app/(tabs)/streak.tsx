import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button, TextButton } from '@/components/Button';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { Icon } from '@/components/Icon';
import { ProgressLine } from '@/components/ProgressLine';
import { Screen } from '@/components/Screen';
import { Wordmark } from '@/components/Wordmark';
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
  openChains,
  practiceStreak,
  todayGoal,
  totalCompletedChains,
  totalFocusSeconds,
  weekChart,
  weekSummary,
} from '@/lib/selectors';
import { useStore } from '@/store';
import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';
import type { Chain } from '@/store/types';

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

  return (
    <Screen bottomPadding={28}>
      <View style={styles.topRow}>
        <Wordmark size={20} />
      </View>

      <AppText variant="pageTitle" style={styles.pageTitle}>
        Streak
      </AppText>
      <AppText variant="base" tone="muted" style={styles.subtitle}>
        Focus minutes keep it alive.
      </AppText>

      <View style={[styles.card, { backgroundColor: colors.node, borderColor: colors.border }]}>
        <View style={styles.heroRow}>
          <View style={styles.heroLeft}>
            <Icon name="flame" size={26} color={colors.accent} />
            <View>
              <AppText variant="pageTitle">{streak}</AppText>
              <AppText variant="base" tone="dim">
                day streak
              </AppText>
            </View>
          </View>
          <View style={styles.heroRight}>
            <AppText variant="base" tone="faint">
              Best
            </AppText>
            <AppText variant="baseStrong" style={styles.bestValue}>
              {best} days
            </AppText>
          </View>
        </View>

        <View style={styles.heroMeter}>
          <ProgressLine
            progress={goal.progress}
            height={3}
            tone={goal.met ? 'success' : 'accent'}
          />
        </View>
        <View style={styles.heroFooter}>
          <AppText variant="base" tone="faint">
            {goal.met ? 'Daily goal met' : `${goal.minutes} of ${goal.goalMinutes} min today`}
          </AppText>
          <AppText variant="base" tone={goal.met ? 'success' : 'faint'}>
            {goal.met ? `${goal.minutes} min` : `${goal.remainingMinutes} min to go`}
          </AppText>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.node, borderColor: colors.border }]}>
        <View style={styles.cardHead}>
          <AppText variant="section">This week</AppText>
          <AppText variant="base" tone="faint">
            {formatWeekRange()}
          </AppText>
        </View>

        <View style={styles.weekRow}>
          {week.map((day, dayIndex) => {
            const future = todayIndex >= 0 && dayIndex > todayIndex;
            return (
              <View key={day.ms} style={styles.day}>
                <AppText variant="base" tone={day.isToday ? 'white' : 'faint'}>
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
                      backgroundColor: day.met ? colors.accentSoft : 'transparent',
                    },
                  ]}
                >
                  {day.met ? (
                    <Icon name="check" size={13} color={colors.accent} strokeWidth={2} />
                  ) : day.partial ? (
                    <View style={[styles.partialDot, { backgroundColor: colors.accent }]} />
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        <AppText variant="base" tone="faint" style={styles.weekCopy}>
          {summary.sessions === 0
            ? `A new week. ${goal.goalMinutes} minutes starts it.`
            : `${summary.days} of 7 days met. ${formatWeekTotal(summary.seconds)} focused.`}
        </AppText>
      </View>

      <View style={[styles.card, { backgroundColor: colors.node, borderColor: colors.border }]}>
        <View style={styles.cardHead}>
          <AppText variant="section">Level {level.number}</AppText>
          <AppText variant="base" tone="faint">
            {formatWeekTotal(total)} focused
          </AppText>
        </View>
        <AppText variant="stat" style={styles.levelName}>
          {level.name}
        </AppText>
        <View style={styles.levelMeter}>
          <ProgressLine progress={level.progress} height={3} />
        </View>
        <AppText variant="base" tone="faint" style={styles.levelCopy}>
          {level.nextName
            ? `${level.remainingMinutes} min to ${level.nextName}`
            : 'The top level. Keep the pace.'}
        </AppText>

        <View style={[styles.statRow, { borderTopColor: colors.border }]}>
          <View style={styles.stat}>
            <AppText variant="stat">{cleared}</AppText>
            <AppText variant="base" tone="faint" style={styles.statLabel}>
              chains cleared
            </AppText>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.stat}>
            <AppText variant="stat">{doneToday}</AppText>
            <AppText variant="base" tone="faint" style={styles.statLabel}>
              done today
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.chainsHead}>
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
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.node, borderColor: colors.borderStrong },
          ]}
        >
          <AppText variant="section">No chains yet.</AppText>
          <AppText variant="base" tone="muted" style={styles.emptyCopy}>
            A chain is a few things, in order. One step shows at a time.
          </AppText>
          <Button
            label="New chain"
            onPress={() => {
              haptics.soft();
              router.push('/chain/edit');
            }}
            style={styles.emptyButton}
          />
        </View>
      ) : null}

      {completed.length > 0 ? (
        <>
          <View style={styles.completedHead}>
            <AppText variant="section">Completed</AppText>
            <AppText variant="base" tone="faint">
              {completed.length}
            </AppText>
          </View>
          <View style={[styles.completedList, { borderColor: colors.border }]}>
            {completed.slice(0, 4).map((chain, index) => (
              <Pressable
                key={chain.id}
                onPress={() => openChain(chain)}
                accessibilityRole="button"
                accessibilityLabel={chain.title}
                style={({ pressed }) => [
                  styles.completedRow,
                  index > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: colors.border,
                  },
                  pressed && styles.pressed,
                ]}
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
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </Screen>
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

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${chain.title}`}
      style={({ pressed }) => [
        styles.chainCard,
        {
          backgroundColor: active ? colors.selected : colors.node,
          borderColor: active ? colors.accent : colors.border,
        },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.chainTop}>
        <AppText variant="base" tone={active ? 'accent' : 'faint'}>
          {active ? 'Active' : 'Waiting'}
        </AppText>
        <Icon name="chevronRight" size={16} color={active ? colors.accent : colors.faint} />
      </View>
      <AppText variant="cardTitle" style={styles.chainTitle} numberOfLines={2}>
        {chain.title}
      </AppText>
      <DeadlineLabel deadline={chain.deadline} style={styles.chainDeadline} />
      <View style={styles.chainMeter}>
        <ProgressLine progress={chainProgress(chain)} height={3} />
      </View>
      <AppText variant="base" tone="faint" style={styles.chainCaption}>
        {chainTasksDone(chain)} of {chain.tasks.length} steps done
      </AppText>
    </Pressable>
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
  subtitle: {
    marginTop: 3,
  },
  card: {
    marginTop: 20,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 16,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  heroLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroRight: {
    alignItems: 'flex-end',
  },
  bestValue: {
    marginTop: 2,
  },
  heroMeter: {
    marginTop: 18,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 9,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  day: {
    width: 40,
    alignItems: 'center',
    gap: 8,
  },
  dayMark: {
    width: 32,
    height: 32,
    borderRadius: radii.input,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  partialDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  weekCopy: {
    marginTop: 14,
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
    marginTop: 18,
    paddingTop: 16,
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
  chainsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 32,
    marginBottom: 10,
    minHeight: 32,
  },
  chainCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: 16,
    marginBottom: 10,
  },
  chainTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chainTitle: {
    marginTop: 6,
  },
  chainDeadline: {
    marginTop: 7,
  },
  chainMeter: {
    marginTop: 16,
  },
  chainCaption: {
    marginTop: 7,
  },
  emptyCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radii.card,
    padding: 18,
    paddingBottom: 12,
  },
  emptyCopy: {
    marginTop: 8,
    maxWidth: 300,
  },
  emptyButton: {
    marginTop: 20,
  },
  completedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    marginBottom: 10,
  },
  completedList: {
    borderWidth: 1,
    borderRadius: radii.card,
    paddingHorizontal: 14,
  },
  completedRow: {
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
  completedText: {
    flex: 1,
    gap: 1,
  },
  pressed: {
    opacity: 0.6,
  },
});
