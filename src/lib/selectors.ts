import {
  addDays,
  dayKey,
  isSameDay,
  isToday,
  shortMonthName,
  startOfDay,
  startOfWeek,
} from './date';
import { totalMinutes } from './format';
import { BAD_DAY_GOAL_MINUTES, DAILY_GOAL_MAX, DAILY_GOAL_STEP } from './practice';
import type { Chain, PracticeState, Session, Settings, Task } from '@/store/types';

export function activeTasks(tasks: Task[], now = Date.now()) {
  const todayStart = startOfDay(now);
  return tasks
    .filter(
      (task) =>
        !task.done &&
        (task.scheduledDate == null || startOfDay(task.scheduledDate) <= todayStart),
    )
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function scheduledTasksForDay(tasks: Task[], dayMs: number) {
  const target = startOfDay(dayMs);
  return tasks
    .filter(
      (task) =>
        !task.done &&
        task.scheduledDate != null &&
        startOfDay(task.scheduledDate) === target,
    )
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function sessionsForDay(sessions: Session[], dayMs: number) {
  const target = startOfDay(dayMs);
  return sessions
    .filter((session) => startOfDay(session.endedAt) === target)
    .sort((a, b) => b.endedAt - a.endedAt);
}

export function finishedOnDay(state: PracticeState, dayMs: number): FinishedItem[] {
  const target = startOfDay(dayMs);
  const quick: FinishedItem[] = state.tasks
    .filter(
      (task) =>
        task.done &&
        task.completedAt &&
        startOfDay(task.completedAt) === target,
    )
    .map((task) => ({
      id: task.id,
      title: task.title,
      completedAt: task.completedAt as number,
      chainTitle: null,
    }));

  const steps: FinishedItem[] = state.chains.flatMap((chain) =>
    chain.tasks
      .filter(
        (task) =>
          task.done &&
          task.completedAt &&
          startOfDay(task.completedAt) === target,
      )
      .map((task) => ({
        id: `${chain.id}:${task.id}`,
        title: task.title,
        completedAt: task.completedAt as number,
        chainTitle: chain.title,
      })),
  );

  return [...quick, ...steps].sort((a, b) => b.completedAt - a.completedAt);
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

export function isBadDayActive(settings: Pick<Settings, 'badDayDate'>, now = Date.now()) {
  return settings.badDayDate != null && isSameDay(settings.badDayDate, now);
}

export function effectiveTodayGoalMinutes(
  settings: Pick<Settings, 'dailyGoalMinutes' | 'badDayDate'>,
  now = Date.now(),
) {
  if (isBadDayActive(settings, now)) {
    return Math.min(settings.dailyGoalMinutes, BAD_DAY_GOAL_MINUTES);
  }
  return settings.dailyGoalMinutes;
}

export function goalBumpSuggestion(
  sessions: Session[],
  settings: Pick<Settings, 'dailyGoalMinutes' | 'goalDays' | 'goalBumpDismissedAt'>,
  now = Date.now(),
): { current: number; next: number; streak: number } | null {
  const current = settings.dailyGoalMinutes;
  if (current >= DAILY_GOAL_MAX) return null;
  if (
    settings.goalBumpDismissedAt != null &&
    now - settings.goalBumpDismissedAt < 7 * 24 * 60 * 60 * 1000
  ) {
    return null;
  }
  const streak = practiceStreak(sessions, current, now, settings.goalDays);
  if (streak < 5) return null;
  return {
    current,
    next: Math.min(DAILY_GOAL_MAX, current + DAILY_GOAL_STEP),
    streak,
  };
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
};

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

/**
 * Counts strict consecutive kept days ending today (or yesterday if today is still open).
 * Non-goal days (days excluded from goalDays) never break the streak.
 */
export function streakInfo(
  sessions: Session[],
  goalMinutes: number,
  now = Date.now(),
  goalDays: number[] = ALL_DAYS,
): StreakInfo {
  const days = focusedDayStarts(sessions, goalMinutes);
  if (days.size === 0) {
    return { streak: 0 };
  }

  const activeSet = new Set(goalDays.length > 0 ? goalDays : ALL_DAYS);
  const earliest = Math.min(...days);
  let cursor = startOfDay(now);

  // If today hasn't met the goal yet (or isn't a goal day), start checking from yesterday.
  if (!days.has(cursor)) {
    cursor = addDays(cursor, -1);
  }

  let streak = 0;
  while (cursor >= earliest) {
    if (days.has(cursor)) {
      streak += 1;
    } else if (activeSet.has(new Date(cursor).getDay())) {
      break;
    }
    cursor = addDays(cursor, -1);
  }

  return { streak };
}

export function practiceStreak(
  sessions: Session[],
  goalMinutes: number,
  now = Date.now(),
  goalDays: number[] = ALL_DAYS,
) {
  return streakInfo(sessions, goalMinutes, now, goalDays).streak;
}

export function longestStreak(
  sessions: Session[],
  goalMinutes: number,
  goalDays: number[] = ALL_DAYS,
) {
  const days = [...focusedDayStarts(sessions, goalMinutes)].sort((a, b) => a - b);
  if (days.length === 0) return 0;

  const activeSet = new Set(goalDays.length > 0 ? goalDays : ALL_DAYS);
  let best = 1;
  let current = 1;
  for (let index = 1; index < days.length; index += 1) {
    let cursor = addDays(days[index - 1], 1);
    let broken = false;
    while (cursor < days[index]) {
      if (activeSet.has(new Date(cursor).getDay())) {
        broken = true;
        break;
      }
      cursor = addDays(cursor, 1);
    }
    if (!broken) {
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
  scheduledCount: number;
};

/** Columns of weeks (Monday first) ending with the current week. */
export function activityWeeks(
  sessions: Session[],
  goalMinutes: number,
  weeks = 12,
  now = Date.now(),
  tasks: Task[] = [],
): ActivityDay[][] {
  const currentWeek = startOfWeek(now);
  const gridStart = addDays(currentWeek, -7 * (weeks - 1));
  const todayStart = startOfDay(now);
  const goalSeconds = goalMinutes * 60;
  const totals = new Map<number, number>();
  const scheduled = new Map<number, number>();

  for (const session of sessions) {
    const day = startOfDay(session.endedAt);
    totals.set(day, (totals.get(day) ?? 0) + session.seconds);
  }

  for (const task of tasks) {
    if (!task.done && task.scheduledDate != null) {
      const day = startOfDay(task.scheduledDate);
      scheduled.set(day, (scheduled.get(day) ?? 0) + 1);
    }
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
        scheduledCount: scheduled.get(ms) ?? 0,
      };
    }),
  );
}

export type CalendarDay = ActivityDay & {
  dayNum: number;
  inMonth: boolean;
  isPast: boolean;
};

/** Monday-first weeks covering the given calendar month (year, 0-based monthIndex). */
export function activityMonth(
  sessions: Session[],
  goalMinutes: number,
  year: number,
  monthIndex: number,
  now = Date.now(),
  tasks: Task[] = [],
): CalendarDay[][] {
  const firstOfMonth = new Date(year, monthIndex, 1).getTime();
  const lastOfMonth = new Date(year, monthIndex + 1, 0).getTime();
  const gridStart = startOfWeek(firstOfMonth);
  const todayStart = startOfDay(now);
  const goalSeconds = goalMinutes * 60;

  const totals = new Map<number, number>();
  const scheduled = new Map<number, number>();

  for (const session of sessions) {
    const day = startOfDay(session.endedAt);
    totals.set(day, (totals.get(day) ?? 0) + session.seconds);
  }

  for (const task of tasks) {
    if (!task.done && task.scheduledDate != null) {
      const day = startOfDay(task.scheduledDate);
      scheduled.set(day, (scheduled.get(day) ?? 0) + 1);
    }
  }

  const weeks: CalendarDay[][] = [];
  let cursor = gridStart;
  while (cursor <= lastOfMonth || weeks.length < 4) {
    const row: CalendarDay[] = [];
    for (let col = 0; col < 7; col += 1) {
      const ms = addDays(cursor, col);
      const date = new Date(ms);
      const seconds = totals.get(ms) ?? 0;
      row.push({
        ms,
        dayNum: date.getDate(),
        inMonth: date.getMonth() === monthIndex && date.getFullYear() === year,
        seconds,
        minutes: totalMinutes(seconds),
        ratio: goalSeconds === 0 ? 1 : Math.min(1, seconds / goalSeconds),
        met: seconds >= goalSeconds,
        isToday: ms === todayStart,
        isPast: ms < todayStart,
        future: ms > todayStart,
        scheduledCount: scheduled.get(ms) ?? 0,
      });
    }
    weeks.push(row);
    cursor = addDays(cursor, 7);
    if (cursor > lastOfMonth && weeks.length >= 4) break;
  }
  return weeks;
}

export type YearMonthMark = {
  column: number;
  label: string;
};

/** 52-week GitHub-style yearly contribution matrix ending on the current week. */
export function activityYearDots(
  sessions: Session[],
  goalMinutes: number,
  now = Date.now(),
  tasks: Task[] = [],
  weeks = 52,
): { columns: ActivityDay[][]; months: YearMonthMark[]; keptDays: number } {
  const columns = activityWeeks(sessions, goalMinutes, weeks, now, tasks);
  const months: YearMonthMark[] = [];
  let lastMonthKey = '';
  let keptDays = 0;

  columns.forEach((week, colIndex) => {
    for (const day of week) {
      if (!day.future && day.met) keptDays += 1;
    }
    // Mark the column containing the 1st of a month (or col 0 for the starting month).
    const firstOfMonthDay = week.find((d) => new Date(d.ms).getDate() === 1);
    const refDate = new Date((firstOfMonthDay ?? week[0]).ms);
    const key = `${refDate.getFullYear()}-${refDate.getMonth()}`;
    if (colIndex === 0 || (firstOfMonthDay && key !== lastMonthKey)) {
      if (colIndex > 0 && months.length > 0 && colIndex - months[months.length - 1].column < 3) {
        return;
      }
      months.push({ column: colIndex, label: shortMonthName(refDate.getMonth()) });
      lastMonthKey = key;
    }
  });

  return { columns, months, keptDays };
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
