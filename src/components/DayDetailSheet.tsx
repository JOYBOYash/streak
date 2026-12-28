import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatHeaderDate, formatTimestampTime, startOfDay } from '@/lib/date';
import { formatDuration, plural } from '@/lib/format';
import { useHaptics } from '@/lib/haptics';
import {
  finishedOnDay,
  scheduledTasksForDay,
  sessionsForDay,
} from '@/lib/selectors';
import { useStore } from '@/store';
import type { Task } from '@/store/types';
import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { radii } from '@/theme/tokens';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button, IconButton } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';
import { Illustration } from './Illustration';
import { PressableScale } from './PressableScale';

export function DayDetailSheet({
  dayMs,
  onClose,
}: {
  dayMs: number | null;
  onClose: () => void;
}) {
  const { state, actions } = useStore();
  const { colors } = useTheme();
  const haptics = useHaptics();
  const [now] = useState(() => Date.now());

  if (dayMs === null) {
    return null;
  }

  const sessions = sessionsForDay(state.sessions, dayMs);
  const finished = finishedOnDay(state, dayMs);
  const scheduled = scheduledTasksForDay(state.tasks, dayMs);
  const totalSeconds = sessions.reduce((sum, s) => sum + s.seconds, 0);
  const goalMet = totalSeconds >= state.settings.dailyGoalMinutes * 60;
  const dateLabel = formatHeaderDate(dayMs);
  const isPastDay = startOfDay(dayMs) < startOfDay(now);

  const hasAnything = sessions.length > 0 || finished.length > 0 || scheduled.length > 0;

  function startScheduledTask(task: Task) {
    haptics.success();
    actions.updateTask(task.id, { scheduledDate: null });
    actions.setActiveChain(null);
    actions.setFocusTask(task.id);
    const minutes = task.plannedMinutes ?? state.settings.lastDuration;
    onClose();
    router.push({ pathname: '/focus', params: { minutes: String(minutes) } });
  }

  function moveToToday(task: Task) {
    haptics.select();
    actions.updateTask(task.id, { scheduledDate: null });
    actions.setFocusTask(task.id);
  }

  function deleteScheduled(task: Task) {
    haptics.light();
    actions.deleteTask(task.id);
  }

  function addTaskForDay() {
    haptics.soft();
    onClose();
    router.push({
      pathname: '/task/new',
      params: { scheduleDate: String(dayMs) },
    });
  }

  return (
    <BottomSheet
      visible={dayMs !== null}
      onClose={onClose}
      title={dateLabel}
      scroll
    >
      <View style={styles.statRow}>
        <View
          style={[
            styles.statPill,
            squircle(radii.pill),
            { backgroundColor: goalMet ? colors.ink : colors.tile },
          ]}
        >
          <Icon
            name="clock"
            size={13}
            color={goalMet ? colors.onInk : colors.strong}
            strokeWidth={2}
          />
          <AppText variant="label" tone={goalMet ? 'onInk' : 'strong'}>
            {totalSeconds > 0 ? `${formatDuration(totalSeconds)} focused` : '0 min'}
          </AppText>
        </View>

        {goalMet ? (
          <View
            style={[
              styles.statPill,
              squircle(radii.pill),
              { backgroundColor: colors.tile },
            ]}
          >
            <Icon name="check" size={13} color={colors.strong} strokeWidth={2.4} />
            <AppText variant="label" tone="strong">
              Goal kept
            </AppText>
          </View>
        ) : null}

        {scheduled.length > 0 ? (
          <View
            style={[
              styles.statPill,
              squircle(radii.pill),
              { backgroundColor: colors.tile },
            ]}
          >
            <Icon name="calendar" size={13} color={colors.strong} strokeWidth={2} />
            <AppText variant="label" tone="strong">
              {scheduled.length} planned
            </AppText>
          </View>
        ) : null}
      </View>

      {!hasAnything ? (
        <Card style={styles.emptyCard}>
          <Illustration name="empty-day" size={120} />
          <AppText variant="cardTitle" style={styles.emptyHeading}>
            {isPastDay ? 'Nothing logged' : 'Nothing planned yet'}
          </AppText>
          <AppText variant="base" tone="muted" style={styles.emptySub}>
            {isPastDay
              ? 'No focus sessions recorded.'
              : 'Plan a task here or start a focus session.'}
          </AppText>
        </Card>
      ) : null}

      {scheduled.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="eyebrow" tone="faint" style={styles.sectionHead}>
            SCHEDULED · {scheduled.length}
          </AppText>
          <View style={styles.stack}>
            {scheduled.map((task) => (
              <Card key={task.id} style={styles.itemCard}>
                <View style={styles.itemTop}>
                  <View style={styles.itemText}>
                    <AppText variant="cardTitle">{task.title}</AppText>
                    <AppText variant="base" tone="faint">
                      {task.plannedMinutes ? `${task.plannedMinutes} min planned` : 'One task'}
                    </AppText>
                  </View>
                  <IconButton
                    name="trash"
                    onPress={() => deleteScheduled(task)}
                    label={`Delete ${task.title}`}
                    size={34}
                    iconSize={15}
                    bordered={false}
                    tone="muted"
                  />
                </View>

                <View style={styles.itemActions}>
                  <PressableScale
                    onPress={() => startScheduledTask(task)}
                    accessibilityRole="button"
                    accessibilityLabel={`Start ${task.title}`}
                    style={[
                      styles.actionPill,
                      squircle(radii.pill),
                      { backgroundColor: colors.ink },
                    ]}
                    pressedStyle={styles.pressed}
                    scaleTo={0.95}
                  >
                    <Icon name="play" size={12} color={colors.onInk} strokeWidth={2.4} />
                    <AppText variant="label" tone="onInk">
                      Start now
                    </AppText>
                  </PressableScale>

                  <PressableScale
                    onPress={() => moveToToday(task)}
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${task.title} to today`}
                    style={[
                      styles.actionPill,
                      squircle(radii.pill),
                      { backgroundColor: colors.tile },
                    ]}
                    pressedStyle={styles.pressed}
                    scaleTo={0.95}
                  >
                    <AppText variant="label" tone="strong">
                      Move to Today
                    </AppText>
                  </PressableScale>
                </View>
              </Card>
            ))}
          </View>
        </View>
      ) : null}

      {sessions.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="eyebrow" tone="faint" style={styles.sectionHead}>
            SESSIONS · {sessions.length}
          </AppText>
          <View style={styles.stack}>
            {sessions.map((session) => {
              const chain = session.chainId
                ? state.chains.find((c) => c.id === session.chainId)
                : null;
              return (
                <Card key={session.id} style={styles.itemCard}>
                  <View style={styles.itemTop}>
                    <View style={styles.itemText}>
                      <AppText variant="cardTitle">
                        {session.taskTitle || 'Focus session'}
                      </AppText>
                      <AppText variant="base" tone="faint">
                        {chain ? `${chain.title} · ` : ''}
                        {formatTimestampTime(session.startedAt)} –{' '}
                        {formatTimestampTime(session.endedAt)}
                      </AppText>
                    </View>
                    <View
                      style={[
                        styles.durationPill,
                        squircle(radii.pill),
                        { backgroundColor: session.completed ? colors.ink : colors.tile },
                      ]}
                    >
                      <AppText
                        variant="label"
                        tone={session.completed ? 'onInk' : 'strong'}
                      >
                        {formatDuration(session.seconds)}
                      </AppText>
                    </View>
                  </View>

                  <View style={styles.metaRow}>
                    <AppText variant="base" tone="muted">
                      {session.completed ? 'Completed' : 'Partial'} · planned{' '}
                      {session.plannedMinutes} min
                    </AppText>
                  </View>

                  {session.note ? (
                    <AppText variant="base" tone="text" style={styles.note}>
                      {session.note}
                    </AppText>
                  ) : null}
                </Card>
              );
            })}
          </View>
        </View>
      ) : null}

      {finished.length > 0 ? (
        <View style={styles.section}>
          <AppText variant="eyebrow" tone="faint" style={styles.sectionHead}>
            COMPLETED · {finished.length} {plural(finished.length, 'ITEM', 'ITEMS')}
          </AppText>
          <Card padded={false} style={styles.doneList}>
            {finished.map((item, index) => (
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
                <View style={styles.itemText}>
                  <AppText variant="cardTitle">{item.title}</AppText>
                  {item.chainTitle ? (
                    <AppText variant="base" tone="faint">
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
        </View>
      ) : null}

      {!isPastDay ? (
        <Button
          label="Plan a task for this day"
          icon={<Icon name="plus" size={16} color={colors.onInk} strokeWidth={2.4} />}
          onPress={addTaskForDay}
          style={styles.planBtn}
        />
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  statRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  emptyCard: {
    padding: 20,
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  emptyHeading: {
    marginTop: 4,
  },
  emptySub: {
    marginTop: 2,
    textAlign: 'center',
  },
  section: {
    marginTop: 14,
  },
  sectionHead: {
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  stack: {
    gap: 8,
  },
  itemCard: {
    padding: 14,
    gap: 8,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  itemText: {
    flex: 1,
    gap: 1,
  },
  durationPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  note: {
    marginTop: 2,
  },
  itemActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 34,
    paddingHorizontal: 13,
  },
  doneList: {
    overflow: 'hidden',
  },
  doneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  doneCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planBtn: {
    marginTop: 18,
    marginBottom: 4,
  },
  pressed: {
    opacity: 0.65,
  },
});
