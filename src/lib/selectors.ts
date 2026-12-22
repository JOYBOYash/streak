import {
  addDays,
  dayKey,
  isSameDay,
  isToday,
  startOfDay,
  startOfWeek,
} from './date';
import { totalMinutes } from './format';
import type { Chain, PracticeState, Session, Task } from '@/store/types';

export function activeTasks(tasks: Task[]) {
  return tasks.filter((task) => !task.done).sort((a, b) => a.createdAt - b.createdAt);
}

export function tasksDoneToday(tasks: Task[]) {
  return tasks
    .filter((task) => task.done && task.completedAt && isToday(task.completedAt))
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
}

export function focusTask(state: PracticeState) {
  return state.tasks.find((task) => task.id === state.focusTaskId && !task.done) ?? null;
}

export function activeChain(state: PracticeState): Chain | null {
  return (
    state.chains.find(
      (chain) => chain.id === state.activeChainId && chain.completedAt === null,
    ) ?? null
  );
}

export function nextChainTask(chain: Chain) {
  return chain.tasks.find((task) => !task.done) ?? null;
}

export function chainTasksDone(chain: Chain) {
  return chain.tasks.filter((task) => task.done).length;
}

export function chainProgress(chain: Chain) {
  if (chain.tasks.length === 0) return 0;
  return chainTasksDone(chain) / chain.tasks.length;
}

export function chainFocusSeconds(sessions: Session[], chainId: string) {
  return sessions
    .filter((session) => session.chainId === chainId)
    .reduce((total, session) => total + session.seconds, 0);
}

export function totalFocusSeconds(sessions: Session[]) {
  return sessions.reduce((total, session) => total + session.seconds, 0);
}

export function sessionsForWeek(sessions: Session[], now = Date.now()) {
  const start = startOfWeek(now);
  const end = addDays(start, 7);
  return sessions.filter((session) => session.endedAt >= start && session.endedAt < end);
}

export type WeekDay = {
  ms: number;
  initial: string;
  isToday: boolean;
  seconds: number;
  minutes: number;
  met: boolean;
  partial: boolean;
};

export function weekChart(
  sessions: Session[],
  goalMinutes: number,
  now = Date.now(),
): WeekDay[] {
  const start = startOfWeek(now);
  const weekSessions = sessionsForWeek(sessions, now);
  const goalSeconds = goalMinutes * 60;
  const initials = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return Array.from({ length: 7 }, (_, index) => {
    const ms = addDays(start, index);
    const seconds = weekSessions
      .filter((session) => isSameDay(session.endedAt, ms))
      .reduce((total, session) => total + session.seconds, 0);
    return {
      ms,
      initial: initials[index],
      isToday: isToday(ms),
      seconds,
      minutes: totalMinutes(seconds),
      met: seconds >= goalSeconds,
      partial: seconds > 0 && seconds < goalSeconds,
    };
  });
}

export function todayFocusSeconds(sessions: Session[]) {
  return sessions
    .filter((session) => isToday(session.endedAt))
    .reduce((total, session) => total + session.seconds, 0);
}

export function todayGoal(sessions: Session[], goalMinutes: number, now = Date.now()) {
  const goalSeconds = goalMinutes * 60;
  const seconds = sessions
    .filter((session) => isSameDay(session.endedAt, now))
    .reduce((total, session) => total + session.seconds, 0);
  return {
    seconds,
    minutes: totalMinutes(seconds),
    goalMinutes,
    goalSeconds,
    progress: goalSeconds === 0 ? 1 : Math.min(1, seconds / goalSeconds),
    met: seconds >= goalSeconds,
    remainingMinutes: Math.max(0, Math.ceil((goalSeconds - seconds) / 60)),
  };
}

export function recentSessions(sessions: Session[], limit = 5) {
  return [...sessions].sort((a, b) => b.endedAt - a.endedAt).slice(0, limit);
}

function focusedDayStarts(sessions: Session[], goalMinutes: number) {
  const goalSeconds = goalMinutes * 60;
  const totals = new Map<number, number>();

  for (const session of sessions) {
    const day = startOfDay(session.endedAt);
    totals.set(day, (totals.get(day) ?? 0) + session.seconds);
  }

  return new Set(
    [...totals.entries()]
      .filter(([, seconds]) => seconds >= goalSeconds)
      .map(([day]) => day),
  );
}

export type StreakInfo = {
  streak: number;
  restDayUsed: boolean;
  restDaysLeft: number;
};

/**
 * Counts consecutive kept days allowing up to 1 automatic rest day per 7 days
 * so a single off day never wipes out an entire streak.
 */
export function streakInfo(
  sessions: Session[],
  goalMinutes: number,
  now = Date.now(),
): StreakInfo {
  const days = focusedDayStarts(sessions, goalMinutes);
  if (days.size === 0) {
    return { streak: 0, restDayUsed: false, restDaysLeft: 1 };
  }

  let cursor = startOfDay(now);
  let restDayUsed = false;
  let lastRestDayAt: number | null = null;

  if (!days.has(cursor)) {
    cursor = addDays(cursor, -1);
  }

  let streak = 0;
  let missedInRow = 0;

  while (true) {
    if (days.has(cursor)) {
      streak += 1;
      missedInRow = 0;
      cursor = addDays(cursor, -1);
      continue;
    }

    // Bridge a single 1-day gap if there is an earlier kept day and no rest day used in 7 days.
    const dayBefore = addDays(cursor, -1);
    const canUseRest =
      missedInRow === 0 &&
      days.has(dayBefore) &&
      (lastRestDayAt === null || addDays(cursor, 7) <= lastRestDayAt);

    if (canUseRest) {
      if (streak > 0 && addDays(cursor, 6) >= startOfDay(now)) {
        restDayUsed = true;
      }
      lastRestDayAt = cursor;
      missedInRow = 1;
      cursor = dayBefore;
      continue;
    }

    break;
  }

  return {
    streak,
    restDayUsed,
    restDaysLeft: restDayUsed ? 0 : 1,
  };
}

export function practiceStreak(
  sessions: Session[],
  goalMinutes: number,
  now = Date.now(),
) {
  return streakInfo(sessions, goalMinutes, now).streak;
}

export function longestStreak(sessions: Session[], goalMinutes: number) {
  const days = [...focusedDayStarts(sessions, goalMinutes)].sort((a, b) => a - b);
  if (days.length === 0) return 0;

  let best = 1;
  let current = 1;
  for (let index = 1; index < days.length; index += 1) {
    if (days[index] === addDays(days[index - 1], 1)) {
      current += 1;
    } else {
      current = 1;
    }
    best = Math.max(best, current);
  }
  return best;
}

export function completedToday(state: PracticeState) {
  const quick = state.tasks.filter(
    (task) => task.done && task.completedAt && isToday(task.completedAt),
  );
  const steps = state.chains.flatMap((chain) =>
    chain.tasks.filter(
      (task) => task.done && task.completedAt && isToday(task.completedAt),
    ),
  );
  return quick.length + steps.length;
}

export type FinishedItem = {
  id: string;
  title: string;
  completedAt: number;
  chainTitle: string | null;
};

export function finishedToday(state: PracticeState): FinishedItem[] {
  const quick: FinishedItem[] = state.tasks
    .filter((task) => task.done && task.completedAt && isToday(task.completedAt))
    .map((task) => ({
      id: task.id,
      title: task.title,
      completedAt: task.completedAt as number,
      chainTitle: null,
    }));

  const steps: FinishedItem[] = state.chains.flatMap((chain) =>
    chain.tasks
      .filter((task) => task.done && task.completedAt && isToday(task.completedAt))
      .map((task) => ({
        id: `${chain.id}:${task.id}`,
        title: task.title,
        completedAt: task.completedAt as number,
        chainTitle: chain.title,
      })),
  );

  return [...quick, ...steps].sort((a, b) => b.completedAt - a.completedAt);
}

export function openChains(chains: Chain[]) {
  return chains
    .filter((chain) => chain.completedAt === null)
    .sort((a, b) => {
      const aDue = a.deadline ?? Number.POSITIVE_INFINITY;
      const bDue = b.deadline ?? Number.POSITIVE_INFINITY;
      if (aDue !== bDue) return aDue - bDue;
      return a.createdAt - b.createdAt;
    });
}

export function completedChains(chains: Chain[]) {
  return chains
    .filter((chain) => chain.completedAt !== null)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
}

export function totalCompletedChains(chains: Chain[]) {
  return chains.reduce(
    (sum, chain) => sum + (chain.completedCount ?? (chain.completedAt !== null ? 1 : 0)),
    0,
  );
}

export type ActivityDay = {
  ms: number;
  seconds: number;
  minutes: number;
  ratio: number;
  met: boolean;
  isToday: boolean;
  future: boolean;
};

/** Columns of weeks (Monday first) ending with the current week. */
export function activityWeeks(
  sessions: Session[],
  goalMinutes: number,
  weeks = 12,
  now = Date.now(),
): ActivityDay[][] {
  const currentWeek = startOfWeek(now);
  const gridStart = addDays(currentWeek, -7 * (weeks - 1));
  const todayStart = startOfDay(now);
  const goalSeconds = goalMinutes * 60;
  const totals = new Map<number, number>();

  for (const session of sessions) {
    const day = startOfDay(session.endedAt);
    totals.set(day, (totals.get(day) ?? 0) + session.seconds);
  }

  return Array.from({ length: weeks }, (_, column) =>
    Array.from({ length: 7 }, (_, row) => {
      const ms = addDays(gridStart, column * 7 + row);
      const seconds = totals.get(ms) ?? 0;
      return {
        ms,
        seconds,
        minutes: totalMinutes(seconds),
        ratio: goalSeconds === 0 ? 1 : Math.min(1, seconds / goalSeconds),
        met: seconds >= goalSeconds,
        isToday: ms === todayStart,
        future: ms > todayStart,
      };
    }),
  );
}

export function weekSummary(sessions: Session[], goalMinutes: number, now = Date.now()) {
  const weekSessions = sessionsForWeek(sessions, now);
  const seconds = weekSessions.reduce((total, session) => total + session.seconds, 0);
  const metDays = focusedDayStarts(weekSessions, goalMinutes).size;
  return {
    sessions: weekSessions.length,
    seconds,
    days: metDays,
    averageSeconds: weekSessions.length > 0 ? seconds / weekSessions.length : 0,
  };
}

export function dayKeyFor(value: number) {
  return dayKey(value);
}
