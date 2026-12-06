import type { SessionLength } from '@/store/types';

export const SESSION_LENGTHS: SessionLength[] = [15, 25, 50];

export const SESSION_CAPTIONS: Record<SessionLength, string> = {
  15: 'A small start. Enough to keep the day.',
  25: 'One focused block. The usual pace.',
  50: 'A long, quiet stretch. For deep work.',
};

export const SETUP_CHECKS = [
  'Phone out of sight',
  'One tab or page open',
  'Water nearby',
] as const;

export const DAILY_GOALS = [10, 15, 20, 30] as const;

export const DAILY_GOAL_CAPTIONS: Record<number, string> = {
  10: 'A small daily promise.',
  15: 'A little more room.',
  20: 'A steady practice.',
  30: 'A serious day.',
};

export const DEFAULT_DAILY_GOAL = 10;

export const MORNING_REMINDER_TIMES = [
  { hour: 7, minute: 0 },
  { hour: 7, minute: 30 },
  { hour: 8, minute: 0 },
  { hour: 8, minute: 30 },
  { hour: 9, minute: 0 },
  { hour: 9, minute: 30 },
] as const;

export const EVENING_REMINDER_TIMES = [
  { hour: 17, minute: 30 },
  { hour: 18, minute: 0 },
  { hour: 18, minute: 30 },
  { hour: 19, minute: 0 },
  { hour: 19, minute: 30 },
  { hour: 20, minute: 0 },
  { hour: 20, minute: 30 },
  { hour: 21, minute: 0 },
] as const;

export const DEADLINE_HOURS = [9, 12, 18, 21] as const;
