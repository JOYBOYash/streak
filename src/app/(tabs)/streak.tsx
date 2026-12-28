import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

import { AnimatedFlame } from '@/components/AnimatedFlame';
import { AppText } from '@/components/AppText';
import { Button, IconButton, TextButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChainBlock } from '@/components/ChainBlock';
import { DayDetailSheet } from '@/components/DayDetailSheet';
import { DeadlineLabel } from '@/components/DeadlineLabel';
import { FadeUp } from '@/components/FadeUp';
import { Icon } from '@/components/Icon';
import { Illustration } from '@/components/Illustration';
import { PressableScale } from '@/components/PressableScale';
import { ProgressLine, SegmentedProgress } from '@/components/ProgressLine';
import { RingProgress } from '@/components/RingProgress';
import { Screen } from '@/components/Screen';
import { ShareCardSheet } from '@/components/ShareCardSheet';
import {
  formatMonthYear,
  formatShortDate,
  startOfDay,
} from '@/lib/date';
import { formatWeekTotal } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import { levelFor } from '@/lib/levels';
import { useReducedMotion } from '@/lib/motion';
import {
  activeChain as selectActiveChain,
  activityMonth,
  activityYearDots,
  chainProgress,
  chainTasksDone,
  completedChains,
  effectiveTodayGoalMinutes,
  goalBumpSuggestion,
  isBadDayActive,
  longestStreak,
  nextChainTask,
  openChains,
  practiceStreak,
  todayGoal,
  totalCompletedChains,
  totalFocusSeconds,
  weekSummary,
  type ActivityDay,
  type CalendarDay,
} from '@/lib/selectors';
import { useStore } from '@/store';
import type { Chain } from '@/store/types';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { useResponsive } from '@/theme/layout';
import { radii, type AppColors } from '@/theme/tokens';

const WEEKDAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
const DOT_SIZE = 10;
const DOT_GAP = 4;
const DOT_PITCH = DOT_SIZE + DOT_GAP;

export default function StreakScreen() {
  const params = useLocalSearchParams<{
    scheduleTitle?: string;
    scheduleMinutes?: string;
  }>();
  const { state, actions } = useStore();
  const { colors, scheme } = useTheme();
  const { isWide } = useResponsive();
  const haptics = useHaptics();
  const reduced = useReducedMotion();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [now] = useState(() => Date.now());
  const todayDate = new Date(now);
  const todayStart = startOfDay(now);

  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [pulse] = useState(() => new Animated.Value(0));
  const yearScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (reduced) {
      pulse.setValue(0.6);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced]);

  const pendingTitle =
    typeof params.scheduleTitle === 'string' && params.scheduleTitle.trim().length > 0
      ? params.scheduleTitle.trim()
      : null;
  const pendingMinutes =
    params.scheduleMinutes && Number.isFinite(Number(params.scheduleMinutes))
      ? Number(params.scheduleMinutes)
      : state.settings.lastDuration;

  const goalMinutes = state.settings.dailyGoalMinutes;
  const badDayActive = isBadDayActive(state.settings, now);
  const effectiveGoal = effectiveTodayGoalMinutes(state.settings, now);
  const goalDays = state.settings.goalDays;
  const baseStreak = practiceStreak(state.sessions, goalMinutes, now, goalDays);
  const goal = todayGoal(state.sessions, effectiveGoal, now);
  const streak =
    badDayActive && goal.met && !todayGoal(state.sessions, goalMinutes, now).met
      ? baseStreak + 1
      : baseStreak;
  const best = Math.max(streak, longestStreak(state.sessions, goalMinutes, goalDays));
  const bump = goalBumpSuggestion(state.sessions, state.settings, now);
  const monthWeeks = activityMonth(
    state.sessions,
    goalMinutes,
    viewYear,
    viewMonth,
    now,
    state.tasks,
  );
  const yearData = activityYearDots(state.sessions, goalMinutes, now, state.tasks, 52);
  const summary = weekSummary(state.sessions, goalMinutes, now);
  const total = totalFocusSeconds(state.sessions);
  const level = levelFor(total);
  const cleared = totalCompletedChains(state.chains);
  const active = selectActiveChain(state);
  const open = openChains(state.chains);
  const waiting = open.filter((chain) => chain.id !== active?.id);
  const completed = completedChains(state.chains);

  const milestoneTarget = Math.max(7, best || 7);
  const pillSlots = Math.min(20, Math.max(7, milestoneTarget));
  const filledPills = Math.min(
    pillSlots,
    Math.round((streak / milestoneTarget) * pillSlots),
  );

  const isViewingCurrentMonth =
    viewYear === todayDate.getFullYear() && viewMonth === todayDate.getMonth();

  function shiftMonth(delta: number) {
    haptics.select();
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function clearScheduleMode() {
    router.setParams({ scheduleTitle: undefined, scheduleMinutes: undefined });
  }

  function handleDayPress(ms: number) {
    const isPastDay = startOfDay(ms) < todayStart;
    if (pendingTitle) {
      if (isPastDay) {
        return;
      }
      haptics.success();
      actions.addTask({
        title: pendingTitle,
        steps: [],
        scheduledDate: ms,
        plannedMinutes: pendingMinutes,
      });
      clearScheduleMode();
      setSelectedDay(ms);
      return;
    }

    haptics.select();
    setSelectedDay(ms);
  }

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

  const todayOutlineOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  const todayOutlineScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.98, 1.045],
  });

  const yearGridWidth = yearData.columns.length * DOT_PITCH - DOT_GAP;

  return (
    <>
      <Screen bottomPadding={126}>
        <FadeUp>
          <View style={styles.header}>
            <AppText variant="pageTitle">Streak</AppText>
            <IconButton
              name="share"
              label="Share streak card"
              onPress={() => {
                haptics.soft();
                setShareOpen(true);
              }}
              size={40}
              iconSize={17}
            />
          </View>
        </FadeUp>

        {pendingTitle ? (
          <FadeUp delay={20}>
            <Card style={styles.scheduleBanner} depth="hero" inverted>
              <View style={styles.scheduleTop}>
                <View style={styles.scheduleText}>
                  <AppText variant="eyebrow" tone="onInk" style={styles.dimOnInk}>
                    PICK A DAY
                  </AppText>
                  <AppText variant="cardTitle" tone="onInk" numberOfLines={2}>
                    {pendingTitle} · {pendingMinutes}m
                  </AppText>
                </View>
                <TextButton
                  label="Cancel"
                  tone="onInk"
                  onPress={clearScheduleMode}
                />
              </View>
              <AppText variant="base" tone="onInk" style={styles.dimOnInk}>
                Select today or any future date below.
              </AppText>
            </Card>
          </FadeUp>
        ) : null}

        {/* Month-wise Activity Calendar (promoted to top while picking a date) */}
        {pendingTitle ? (
          <MonthActivitySection
            viewYear={viewYear}
            viewMonth={viewMonth}
            isViewingCurrentMonth={isViewingCurrentMonth}
            monthWeeks={monthWeeks}
            summary={summary}
            picking={Boolean(pendingTitle)}
            todayOutlineOpacity={todayOutlineOpacity}
            todayOutlineScale={todayOutlineScale}
            onShiftMonth={shiftMonth}
            onResetMonth={() => {
              haptics.select();
              setViewYear(todayDate.getFullYear());
              setViewMonth(todayDate.getMonth());
            }}
            onPressDay={handleDayPress}
          />
        ) : null}

        <FadeUp delay={50}>
          <Card style={styles.hero} depth="hero" inverted>
            <View style={styles.heroTop}>
              <View style={styles.heroBadge}>
                <AnimatedFlame size={14} active={streak > 0 || goal.met} />
                <AppText variant="eyebrow" tone="onInk">
                  CURRENT STREAK
                </AppText>
              </View>
              <AppText variant="label" tone="onInk" style={styles.dimOnInk}>
                Best {best}
              </AppText>
            </View>

            <View style={styles.streakRow}>
              <AppText variant="streak" tone="onInk">
                {streak}
              </AppText>
              <AppText variant="body" tone="onInk" style={styles.streakWords}>
                {streak === 1 ? 'day kept' : 'days kept'}
              </AppText>
            </View>

            <View style={styles.pillBar}>
              {Array.from({ length: pillSlots }, (_, index) => {
                const lit = index < filledPills;
                return (
                  <View
                    key={index}
                    style={[
                      styles.pillBlock,
                      {
                        backgroundColor: lit
                          ? colors.onInk
                          : 'rgba(128, 128, 128, 0.28)',
                      },
                    ]}
                  />
                );
              })}
            </View>

            <View style={styles.meterRow}>
              <AppText variant="base" tone="onInk" style={styles.dimOnInk}>
                {goal.minutes} of {goal.goalMinutes} min today
                {badDayActive ? ' (fallback)' : ''}
              </AppText>
              <AppText variant="baseStrong" tone="onInk">
                {goal.met ? 'Goal done' : `${goal.remainingMinutes} min left`}
              </AppText>
            </View>
          </Card>
        </FadeUp>

        {bump ? (
          <FadeUp delay={70}>
            <Card style={styles.bumpCard} depth="card">
              <View style={styles.bumpCopy}>
                <AppText variant="cardTitle">
                  Ready for {bump.next} min/day?
                </AppText>
                <AppText variant="base" tone="muted">
                  {bump.streak} days kept at {bump.current}m. Raise it gently or keep it easy.
                </AppText>
              </View>
              <View style={styles.bumpActions}>
                <Button
                  label={`Bump to ${bump.next}m`}
                  onPress={() => {
                    haptics.success();
                    actions.updateSettings({
                      dailyGoalMinutes: bump.next,
                      goalBumpDismissedAt: null,
                    });
                  }}
                />
                <TextButton
                  label={`Keep ${bump.current}m`}
                  tone="muted"
                  onPress={() => {
                    haptics.select();
                    actions.updateSettings({ goalBumpDismissedAt: now });
                  }}
                />
              </View>
            </Card>
          </FadeUp>
        ) : null}

        <FadeUp delay={90}>
          <View style={[styles.tileGrid, isWide && styles.tileGridWide]}>
            <Card style={[styles.tile, isWide && styles.tileWide]} depth="card">
              <View style={styles.tileHead}>
                <AnimatedFlame size={15} active={best > 0} />
                <AppText variant="label" tone="faint">
                  Best
                </AppText>
              </View>
              <AppText variant="stat">{best}</AppText>
              <AppText variant="base" tone="faint">
                {best === 1 ? 'day' : 'days'}
              </AppText>
            </Card>

            <Card style={[styles.tile, isWide && styles.tileWide]} depth="card">
              <View style={styles.tileHead}>
                <Icon name="clock" size={14} color={colors.muted} strokeWidth={2} />
                <AppText variant="label" tone="faint">
                  Focus
                </AppText>
              </View>
              <AppText variant="stat" numberOfLines={1}>
                {formatWeekTotal(total)}
              </AppText>
              <AppText variant="base" tone="faint">
                all time
              </AppText>
            </Card>

            <Card style={[styles.tile, isWide && styles.tileWide]} depth="card">
              <View style={styles.tileHead}>
                <Icon name="chain" size={14} color={colors.muted} strokeWidth={2} />
                <AppText variant="label" tone="faint">
                  Chains
                </AppText>
              </View>
              <AppText variant="stat">{cleared}</AppText>
              <AppText variant="base" tone="faint">
                completed
              </AppText>
            </Card>

            <Card style={[styles.tile, isWide && styles.tileWide]} depth="card">
              <View style={styles.tileHead}>
                <Icon name="target" size={14} color={colors.muted} strokeWidth={2} />
                <AppText variant="label" tone="faint">
                  Goal
                </AppText>
              </View>
              <View style={styles.goalRingRow}>
                <AppText variant="stat">{Math.round(goal.progress * 100)}%</AppText>
                <RingProgress progress={goal.progress} size={34} strokeWidth={4} />
              </View>
              <AppText variant="base" tone="faint">
                today
              </AppText>
            </Card>
          </View>
        </FadeUp>

        {!pendingTitle ? (
          <FadeUp delay={120}>
            <MonthActivitySection
              viewYear={viewYear}
              viewMonth={viewMonth}
              isViewingCurrentMonth={isViewingCurrentMonth}
              monthWeeks={monthWeeks}
              summary={summary}
              picking={false}
              todayOutlineOpacity={todayOutlineOpacity}
              todayOutlineScale={todayOutlineScale}
              onShiftMonth={shiftMonth}
              onResetMonth={() => {
                haptics.select();
                setViewYear(todayDate.getFullYear());
                setViewMonth(todayDate.getMonth());
              }}
              onPressDay={handleDayPress}
            />
          </FadeUp>
        ) : null}

        {/* Separate Yearly Progress GitHub-style glowing dot graph */}
        <FadeUp delay={150}>
          <View style={styles.sectionHead}>
            <AppText variant="section">Year</AppText>
            <AppText variant="label" tone="faint">
              {yearData.keptDays} {yearData.keptDays === 1 ? 'day' : 'days'} kept
            </AppText>
          </View>
          <Card style={styles.yearCard}>
            <ScrollView
              ref={yearScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              onContentSizeChange={() => {
                yearScrollRef.current?.scrollToEnd({ animated: false });
              }}
              contentContainerStyle={styles.yearScrollContent}
            >
              <View style={{ width: yearGridWidth }}>
                <View style={styles.yearMonths}>
                  {yearData.months.map((mark) => (
                    <AppText
                      key={`${mark.label}-${mark.column}`}
                      variant="label"
                      tone="faint"
                      style={[
                        styles.yearMonthLabel,
                        { left: mark.column * DOT_PITCH },
                      ]}
                    >
                      {mark.label}
                    </AppText>
                  ))}
                </View>

                <View style={styles.yearGrid}>
                  {yearData.columns.map((week, colIndex) => (
                    <View key={`wk-${colIndex}`} style={styles.yearCol}>
                      {week.map((day, rowIndex) => (
                        <PressableScale
                          key={`${colIndex}-${rowIndex}`}
                          onPress={() => handleDayPress(day.ms)}
                          accessibilityRole="button"
                          accessibilityLabel={`${formatShortDate(day.ms)}, ${day.minutes} min focused`}
                          scaleTo={0.78}
                          style={[
                            styles.yearDot,
                            yearDotStyle(day, colors, scheme),
                          ]}
                        />
                      ))}
                    </View>
                  ))}
                </View>
              </View>
            </ScrollView>

            <View style={[styles.yearFoot, { borderTopColor: colors.border }]}>
              <AppText variant="label" tone="faint">
                Last 52 weeks
              </AppText>
              <View style={styles.legend}>
                <AppText variant="label" tone="faint">
                  Less
                </AppText>
                {[0, 0.3, 0.6, 1].map((lvl) => (
                  <View
                    key={lvl}
                    style={[
                      styles.legendDot,
                      lvl === 0
                        ? { backgroundColor: colors.tile }
                        : lvl === 1
                          ? [
                              { backgroundColor: colors.strong },
                              glowShadow(colors.strong, scheme, 1),
                            ]
                          : { backgroundColor: colors.strong, opacity: lvl },
                    ]}
                  />
                ))}
                <AppText variant="label" tone="faint">
                  More
                </AppText>
              </View>
            </View>
          </Card>
        </FadeUp>

        <FadeUp delay={180}>
          <View style={styles.sectionHead}>
            <AppText variant="section">Chains</AppText>
            {open.length > 0 ? <TextButton label="New" onPress={newChain} /> : null}
          </View>

          {open.length > 0 ? (
            <View>
              {(() => {
                const stacked = active ? [active, ...waiting] : waiting;
                return stacked.map((chain, idx) => (
                  <ChainCard
                    key={chain.id}
                    chain={chain}
                    active={active?.id === chain.id}
                    hasTopSocket={idx > 0}
                    hasBottomStud={idx < stacked.length - 1}
                    onPress={() => openChain(chain)}
                  />
                ));
              })()}
            </View>
          ) : null}

          {open.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Illustration name="empty-chain" size={126} />
              <AppText variant="taskTitleSmall">No open chains.</AppText>
              <AppText variant="base" tone="muted" style={styles.emptyCopy}>
                Snap blocks together so you keep moving without stalling.
              </AppText>
              <Button label="Build a chain" onPress={newChain} style={styles.emptyButton} />
            </Card>
          ) : null}
        </FadeUp>

        <FadeUp delay={210}>
          <View style={styles.sectionHead}>
            <AppText variant="section">Level {level.number}</AppText>
            <AppText variant="label" tone="faint">
              {level.name}
            </AppText>
          </View>
          <Card>
            <View style={styles.levelRow}>
              <AppText variant="taskTitleSmall">{level.name}</AppText>
              <AppText variant="label" tone="faint">
                {level.nextName ? `${level.remainingMinutes} min left` : 'Max'}
              </AppText>
            </View>
            <View style={styles.levelMeter}>
              <ProgressLine progress={level.progress} height={6} />
            </View>
          </Card>
        </FadeUp>

        {completed.length > 0 ? (
          <FadeUp delay={240}>
            <View style={styles.sectionHead}>
              <AppText variant="section">Finished</AppText>
              <AppText variant="label" tone="faint">
                {completed.length}
              </AppText>
            </View>
            <Card padded={false} style={styles.finishedCard}>
              {completed.slice(0, 6).map((chain, index) => {
                const count = chain.completedCount ?? 1;
                return (
                  <View
                    key={chain.id}
                    style={[
                      styles.completedRow,
                      index > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.border,
                      },
                    ]}
                  >
                    <PressableScale
                      onPress={() => openChain(chain)}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${chain.title}`}
                      style={styles.completedMain}
                      pressedStyle={styles.pressed}
                      scaleTo={0.99}
                    >
                      <View style={[styles.doneBadge, { backgroundColor: colors.tile }]}>
                        <Icon name="check" size={13} color={colors.strong} strokeWidth={2.4} />
                      </View>
                      <View style={styles.completedText}>
                        <AppText variant="cardTitle" numberOfLines={1}>
                          {chain.title}
                        </AppText>
                        <AppText variant="base" tone="faint" numberOfLines={1}>
                          {chain.tasks.length} {chain.tasks.length === 1 ? 'block' : 'blocks'}
                          {count > 1 ? ` · ${count}×` : ''}
                          {chain.completedAt ? ` · ${formatShortDate(chain.completedAt)}` : ''}
                        </AppText>
                      </View>
                    </PressableScale>

                    <PressableScale
                      onPress={() => runAgain(chain)}
                      accessibilityRole="button"
                      accessibilityLabel={`Run ${chain.title} again`}
                      style={[
                        styles.replayPill,
                        squircle(radii.pill),
                        { backgroundColor: colors.tile },
                      ]}
                      pressedStyle={styles.pressed}
                      scaleTo={0.93}
                    >
                      <Icon name="repeat" size={13} color={colors.strong} strokeWidth={2.1} />
                      <AppText variant="label" tone="strong">
                        Run
                      </AppText>
                    </PressableScale>
                  </View>
                );
              })}
            </Card>
          </FadeUp>
        ) : null}
      </Screen>

      <DayDetailSheet
        dayMs={selectedDay}
        onClose={() => setSelectedDay(null)}
      />

      <ShareCardSheet
        visible={shareOpen}
        onClose={() => setShareOpen(false)}
        streak={streak}
        best={best}
        totalSeconds={total}
        chainsDone={cleared}
        goalDaysMet={summary.days}
      />
    </>
  );
}

function MonthActivitySection({
  viewYear,
  viewMonth,
  isViewingCurrentMonth,
  monthWeeks,
  summary,
  picking,
  todayOutlineOpacity,
  todayOutlineScale,
  onShiftMonth,
  onResetMonth,
  onPressDay,
}: {
  viewYear: number;
  viewMonth: number;
  isViewingCurrentMonth: boolean;
  monthWeeks: CalendarDay[][];
  summary: ReturnType<typeof weekSummary>;
  picking: boolean;
  todayOutlineOpacity: Animated.AnimatedInterpolation<number>;
  todayOutlineScale: Animated.AnimatedInterpolation<number>;
  onShiftMonth: (delta: number) => void;
  onResetMonth: () => void;
  onPressDay: (ms: number) => void;
}) {
  const { colors, scheme } = useTheme();

  return (
    <View>
      <View style={styles.sectionHead}>
        <AppText variant="section">Activity</AppText>
        {!isViewingCurrentMonth ? (
          <TextButton label="Today" onPress={onResetMonth} />
        ) : null}
      </View>

      <Card style={styles.activityCard}>
        <View style={styles.monthBar}>
          <IconButton
            name="chevronLeft"
            label="Previous month"
            size={36}
            iconSize={16}
            bordered={false}
            tone="muted"
            onPress={() => onShiftMonth(-1)}
          />
          <AppText variant="cardTitle">{formatMonthYear(viewYear, viewMonth)}</AppText>
          <IconButton
            name="chevronRight"
            label="Next month"
            size={36}
            iconSize={16}
            bordered={false}
            tone="muted"
            onPress={() => onShiftMonth(1)}
          />
        </View>

        <View style={styles.monthWeekLabels}>
          {WEEKDAY_LABELS.map((lbl, idx) => (
            <AppText
              key={`mw-${idx}`}
              variant="label"
              tone="faint"
              style={styles.monthColLabel}
            >
              {lbl}
            </AppText>
          ))}
        </View>

        <View style={styles.monthGrid}>
          {monthWeeks.map((week, rowIdx) => (
            <View key={`mr-${rowIdx}`} style={styles.monthRow}>
              {week.map((day) => {
                const pickDisabled = picking && day.isPast;
                const cellFill = calendarCellStyle(day, colors, scheme, picking);
                const textTone = !day.inMonth
                  ? 'faint'
                  : day.met && !picking
                    ? 'onInk'
                    : day.isToday
                      ? 'strong'
                      : day.future
                        ? 'muted'
                        : 'strong';

                return (
                  <View key={day.ms} style={styles.monthCellOuter}>
                    {day.isToday ? (
                      <Animated.View
                        pointerEvents="none"
                        style={[
                          styles.todayPulseRing,
                          squircle(14),
                          {
                            borderColor: colors.strong,
                            opacity: todayOutlineOpacity,
                            transform: [{ scale: todayOutlineScale }],
                          },
                        ]}
                      />
                    ) : null}
                    <PressableScale
                      disabled={pickDisabled}
                      onPress={() => onPressDay(day.ms)}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: pickDisabled }}
                      accessibilityLabel={`${formatShortDate(day.ms)}${
                        day.isToday ? ', today' : ''
                      }, ${day.minutes} minutes focused${
                        day.scheduledCount > 0 ? `, ${day.scheduledCount} planned` : ''
                      }`}
                      scaleTo={0.9}
                      style={[
                        styles.monthCell,
                        squircle(12),
                        cellFill,
                        !day.inMonth && styles.outOfMonth,
                        pickDisabled && styles.pickDisabled,
                      ]}
                    >
                      <AppText
                        variant={day.isToday ? 'baseStrong' : 'label'}
                        tone={textTone}
                        style={styles.monthDayNum}
                      >
                        {day.dayNum}
                      </AppText>
                      {day.scheduledCount > 0 && !day.met ? (
                        <View
                          style={[
                            styles.plannedBar,
                            { backgroundColor: colors.strong },
                          ]}
                        />
                      ) : null}
                    </PressableScale>
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        <View style={[styles.weekFoot, { borderTopColor: colors.border }]}>
          <AppText variant="label" tone="faint">
            {summary.days} of 7 days this week
          </AppText>
          <AppText variant="label" tone="strong">
            {formatWeekTotal(summary.seconds)}
          </AppText>
        </View>
      </Card>
    </View>
  );
}

function calendarCellStyle(
  day: CalendarDay,
  colors: AppColors,
  scheme: 'light' | 'dark',
  picking: boolean,
): ViewStyle {
  if (picking) {
    if (day.isPast) {
      return { backgroundColor: 'transparent' };
    }
    if (day.isToday) {
      return { backgroundColor: colors.tile, borderColor: colors.strong, borderWidth: 1.5 };
    }
    return {
      backgroundColor: colors.tile,
      borderColor: colors.borderStrong,
      borderWidth: StyleSheet.hairlineWidth,
    };
  }

  if (day.future) {
    return {
      backgroundColor: 'transparent',
      borderColor: day.scheduledCount > 0 ? colors.borderStrong : colors.border,
      borderWidth: day.scheduledCount > 0 ? 1 : StyleSheet.hairlineWidth,
    };
  }
  if (day.met) {
    return { backgroundColor: colors.strong };
  }
  if (day.seconds > 0) {
    // Use RGBA background alpha instead of container opacity so the day number stays crisp at 100%.
    const alpha = day.ratio < 0.35 ? 0.16 : day.ratio < 0.7 ? 0.28 : 0.42;
    return {
      backgroundColor:
        scheme === 'dark'
          ? `rgba(255, 255, 255, ${alpha})`
          : `rgba(0, 0, 0, ${alpha})`,
    };
  }
  return {
    backgroundColor: day.inMonth
      ? colors.tile
      : scheme === 'dark'
        ? 'rgba(255, 255, 255, 0.03)'
        : 'rgba(0, 0, 0, 0.03)',
  };
}

function glowShadow(color: string, scheme: 'light' | 'dark', strength: number): ViewStyle {
  const alpha = scheme === 'dark' ? 0.65 * strength : 0.28 * strength;
  if (Platform.OS === 'web') {
    const rgba =
      scheme === 'dark'
        ? `rgba(255, 255, 255, ${alpha.toFixed(2)})`
        : `rgba(0, 0, 0, ${alpha.toFixed(2)})`;
    return {
      boxShadow: `0 0 ${Math.round(6 * strength)}px ${rgba}`,
    } as unknown as ViewStyle;
  }
  return {
    shadowColor: color,
    shadowOpacity: alpha,
    shadowRadius: 4 * strength,
    shadowOffset: { width: 0, height: 0 },
  };
}

function yearDotStyle(
  day: ActivityDay,
  colors: AppColors,
  scheme: 'light' | 'dark',
): ViewStyle {
  if (day.future) {
    return {
      backgroundColor: colors.tile,
      opacity: day.scheduledCount > 0 ? 0.75 : 0.28,
    };
  }
  if (day.seconds <= 0) {
    return {
      backgroundColor: colors.tile,
      opacity: day.isToday ? 0.95 : 0.65,
      borderWidth: day.isToday ? 1.2 : 0,
      borderColor: day.isToday ? colors.strong : 'transparent',
    };
  }
  if (day.met) {
    return {
      backgroundColor: colors.strong,
      ...glowShadow(colors.strong, scheme, 1.15),
    };
  }
  const intensity = day.ratio < 0.34 ? 0.3 : day.ratio < 0.67 ? 0.55 : 0.78;
  return {
    backgroundColor: colors.strong,
    opacity: intensity,
    ...glowShadow(colors.strong, scheme, intensity * 0.75),
  };
}

function ChainCard({
  chain,
  active = false,
  hasTopSocket = false,
  hasBottomStud = false,
  onPress,
}: {
  chain: Chain;
  active?: boolean;
  hasTopSocket?: boolean;
  hasBottomStud?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const next = nextChainTask(chain);
  const done = chainTasksDone(chain);
  const progress = chainProgress(chain);

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Open ${chain.title}`}
      pressedStyle={styles.pressed}
      scaleTo={0.985}
    >
      <ChainBlock
        hasTopSocket={hasTopSocket}
        hasBottomStud={hasBottomStud}
        inverted={active}
        selected={active}
      >
        <View style={styles.chainInner}>
          <View style={styles.chainRow}>
            <RingProgress progress={progress} size={46} strokeWidth={4} inverted={active}>
              <AppText variant="baseStrong" tone={active ? 'onInk' : 'strong'}>
                {done}
              </AppText>
            </RingProgress>

            <View style={styles.chainText}>
              <View style={styles.chainMetaTop}>
                <AppText
                  variant="eyebrow"
                  tone={active ? 'onInk' : 'faint'}
                  style={active ? styles.dimOnInk : undefined}
                >
                  {active ? 'ON TODAY' : 'CHAIN'}
                </AppText>
                <DeadlineLabel inverted={active} deadline={chain.deadline} />
              </View>
              <AppText variant="cardTitle" tone={active ? 'onInk' : 'strong'} numberOfLines={1}>
                {chain.title}
              </AppText>
              {next ? (
                <AppText
                  variant="base"
                  tone={active ? 'onInk' : 'muted'}
                  style={active ? styles.dimOnInk : undefined}
                  numberOfLines={1}
                >
                  Next: {next.title}
                </AppText>
              ) : null}
            </View>

            <Icon
              name="chevronRight"
              size={18}
              color={active ? colors.onInk : colors.faint}
            />
          </View>

          <View style={styles.chainMeter}>
            <SegmentedProgress
              inverted={active}
              total={chain.tasks.length}
              done={done}
              current={
                next ? chain.tasks.findIndex((task) => task.id === next.id) : null
              }
              height={4}
            />
          </View>
        </View>
      </ChainBlock>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
    marginBottom: 4,
  },
  scheduleBanner: {
    marginTop: 12,
    padding: 18,
    gap: 6,
  },
  scheduleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  scheduleText: {
    flex: 1,
    gap: 2,
  },
  hero: {
    marginTop: 14,
    padding: 24,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(128, 128, 128, 0.24)',
  },
  bumpCard: {
    marginTop: 14,
    padding: 18,
    gap: 14,
  },
  bumpCopy: {
    gap: 3,
  },
  bumpActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  dimOnInk: {
    opacity: 0.72,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
    marginTop: 14,
  },
  streakWords: {
    paddingBottom: 12,
    opacity: 0.78,
  },
  pillBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 16,
  },
  pillBlock: {
    flex: 1,
    height: 16,
    borderRadius: 5,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 12,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 16,
  },
  tileGridWide: {
    flexWrap: 'nowrap',
  },
  tile: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 136,
    minHeight: 124,
    padding: 16,
    justifyContent: 'space-between',
  },
  tileWide: {
    flexBasis: 'auto',
    minWidth: 0,
    flex: 1,
  },
  tileHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  goalRingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 26,
    marginBottom: 10,
    paddingHorizontal: 2,
    minHeight: 28,
  },
  activityCard: {
    padding: 16,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  monthWeekLabels: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  monthColLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
  },
  monthGrid: {
    gap: 6,
  },
  monthRow: {
    flexDirection: 'row',
    gap: 6,
  },
  monthCellOuter: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 48,
    position: 'relative',
  },
  todayPulseRing: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderWidth: 1.8,
    zIndex: 0,
  },
  monthCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    zIndex: 1,
  },
  outOfMonth: {
    opacity: 0.45,
  },
  pickDisabled: {
    opacity: 0.28,
  },
  monthDayNum: {
    fontVariant: ['tabular-nums'],
    fontSize: 13,
    lineHeight: 16,
  },
  plannedBar: {
    width: 12,
    height: 2.5,
    borderRadius: 2,
    position: 'absolute',
    bottom: 5,
  },
  weekFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  yearCard: {
    padding: 18,
  },
  yearScrollContent: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  yearMonths: {
    position: 'relative',
    height: 18,
    marginBottom: 4,
  },
  yearMonthLabel: {
    position: 'absolute',
    top: 0,
    fontSize: 10.5,
  },
  yearGrid: {
    flexDirection: 'row',
    gap: DOT_GAP,
  },
  yearCol: {
    gap: DOT_GAP,
  },
  yearDot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  yearFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  chainInner: {
    width: '100%',
  },
  chainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  chainText: {
    flex: 1,
    gap: 2,
  },
  chainMetaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chainMeter: {
    marginTop: 14,
  },
  emptyCard: {
    padding: 22,
    alignItems: 'center',
    gap: 6,
  },
  emptyCopy: {
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyButton: {
    alignSelf: 'center',
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  levelMeter: {
    marginTop: 2,
  },
  finishedCard: {
    overflow: 'hidden',
  },
  completedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  completedMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  doneBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedText: {
    flex: 1,
    gap: 1,
  },
  replayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  pressed: {
    opacity: 0.6,
  },
});
