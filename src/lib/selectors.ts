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

export function practiceStreak(
  sessions: Session[],
  goalMinutes: number,
  now = Date.now(),
) {
  const days = focusedDayStarts(sessions, goalMinutes);
  if (days.size === 0) return 0;

  let cursor = startOfDay(now);
  if (!days.has(cursor)) {
    cursor = addDays(cursor, -1);
  }

  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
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
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function completedChains(chains: Chain[]) {
  return chains
    .filter((chain) => chain.completedAt !== null)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
}

export function totalCompletedChains(chains: Chain[]) {
  return chains.filter((chain) => chain.completedAt !== null).length;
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
