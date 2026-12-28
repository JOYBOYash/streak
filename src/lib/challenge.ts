import type { ChallengeCheckIn, ChallengeState } from '@/store/types';
import { addDays, dayKey, startOfDay } from './date';

export const CHALLENGE_TOTAL_DAYS = 21;
export const QUITTERS_DAY = 12;

export const RESOLUTION_SUGGESTIONS = [
  'Run 2 km',
  'Read 10 pages',
  '20m deep focus',
  'No scrolling in bed',
] as const;

/**
 * Returns the target January challenge year:
 * - In Nov/Dec, targets the upcoming January (e.g. Dec 2026 -> 2027).
 * - Otherwise targets the current year (Jan..Oct -> current year).
 */
export function challengeYearFor(now = Date.now()): number {
  const d = new Date(now);
  return d.getMonth() >= 10 ? d.getFullYear() + 1 : d.getFullYear();
}

export type ChallengePhase = 'prelaunch' | 'live' | 'ended';

export function challengePhaseFor(now = Date.now(), year = challengeYearFor(now)): ChallengePhase {
  const todayStart = startOfDay(now);
  const startMs = new Date(year, 0, 1).getTime();
  const endMs = new Date(year, 0, CHALLENGE_TOTAL_DAYS).getTime();
  if (todayStart < startMs) return 'prelaunch';
  if (todayStart > endMs) return 'ended';
  return 'live';
}

export function daysUntilChallengeStart(now = Date.now(), year = challengeYearFor(now)): number {
  const todayStart = startOfDay(now);
  const startMs = new Date(year, 0, 1).getTime();
  if (todayStart >= startMs) return 0;
  return Math.max(0, Math.round((startMs - todayStart) / (24 * 60 * 60 * 1000)));
}

/**
 * Determines the day number (1..21) for a check-in:
 * - Inside Jan 1–Jan 21 of the challenge year: maps directly to calendar day (Jan 12 === Day 12).
 * - Outside that window (e.g. early pre-launch / practice): increments sequentially (1..21).
 */
export function resolveDayNumberFor(
  challenge: Pick<ChallengeState, 'year' | 'checkIns'>,
  now = Date.now(),
): number {
  const key = dayKey(now);
  const existing = challenge.checkIns.find((item) => item.dayKey === key);
  if (existing) return existing.dayNumber;

  const d = new Date(now);
  if (d.getFullYear() === challenge.year && d.getMonth() === 0 && d.getDate() >= 1 && d.getDate() <= CHALLENGE_TOTAL_DAYS) {
    return d.getDate();
  }

  const maxLogged = challenge.checkIns.reduce((max, item) => Math.max(max, item.dayNumber), 0);
  return Math.min(CHALLENGE_TOTAL_DAYS, maxLogged + 1);
}

/**
 * Computes consecutive daily check-in streak ending today (or yesterday if today is open).
 */
export function challengeStreak(checkIns: ChallengeCheckIn[], now = Date.now()): number {
  if (checkIns.length === 0) return 0;
  const keys = new Set(checkIns.map((item) => item.dayKey));
  let cursor = startOfDay(now);
  if (!keys.has(dayKey(cursor))) {
    cursor = addDays(cursor, -1);
  }
  let count = 0;
  while (keys.has(dayKey(cursor))) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function getChallengeSummary(challenge: ChallengeState, now = Date.now()) {
  const todayKey = dayKey(now);
  const todayEntry = challenge.checkIns.find((item) => item.dayKey === todayKey) ?? null;
  const phase = challengePhaseFor(now, challenge.year);
  const daysToStart = daysUntilChallengeStart(now, challenge.year);
  const currentDay = resolveDayNumberFor(challenge, now);
  const uniqueCheckedDays = new Set(challenge.checkIns.map((item) => item.dayNumber));
  const checkedCount = uniqueCheckedDays.size;
  const streak = challengeStreak(challenge.checkIns, now);
  const beatQuittersDay =
    checkedCount >= QUITTERS_DAY || uniqueCheckedDays.has(QUITTERS_DAY);
  const smashed = checkedCount >= CHALLENGE_TOTAL_DAYS;

  const headline =
    smashed
      ? 'CHALLENGE SMASHED!'
      : todayEntry && todayEntry.dayNumber === QUITTERS_DAY
        ? "QUITTER'S DAY BEATEN!"
        : todayEntry
          ? `DAY ${todayEntry.dayNumber} SMASHED!`
          : currentDay === QUITTERS_DAY
            ? "QUITTER'S DAY · DAY 12"
            : `DAY ${currentDay} / ${CHALLENGE_TOTAL_DAYS}`;

  const sortedCheckIns = [...challenge.checkIns].sort((a, b) => b.completedAt - a.completedAt);

  return {
    phase,
    daysToStart,
    currentDay,
    todayEntry,
    completedToday: todayEntry !== null,
    checkedCount,
    checkedDaySet: uniqueCheckedDays,
    streak,
    beatQuittersDay,
    smashed,
    headline,
    sortedCheckIns,
  };
}
