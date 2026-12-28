import type { SessionLength } from '@/store/types';

export const SESSION_MIN = 5;
export const SESSION_MAX = 60;
export const SESSION_STEP = 5;

export const SESSION_LENGTHS: SessionLength[] = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];

export const DAILY_GOAL_MIN = 5;
export const DAILY_GOAL_MAX = 60;
export const DAILY_GOAL_STEP = 5;
export const DEFAULT_DAILY_GOAL = 5;
export const BAD_DAY_GOAL_MINUTES = 5;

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
