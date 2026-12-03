import { calendarDayOffset, formatShortDate, formatTimeOfDay } from './date';

export type DeadlinePreset = 'today' | 'tomorrow' | 'in2';

export const DEADLINE_PRESETS: { value: DeadlinePreset; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'in2', label: 'In 2 days' },
];

export function isOverdue(deadline: number, now = Date.now()) {
  return deadline < now;
}

export function deadlinePresetFor(deadline: number, now = Date.now()): DeadlinePreset | null {
  const offset = calendarDayOffset(deadline, now);
  if (offset === 0) return 'today';
  if (offset === 1) return 'tomorrow';
  if (offset === 2) return 'in2';
  return null;
}

export function deadlineForPreset(
  preset: DeadlinePreset,
  hour: number,
  now = Date.now(),
): number {
  const date = new Date(now);
  const offset = preset === 'today' ? 0 : preset === 'tomorrow' ? 1 : 2;
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + offset,
    hour,
    0,
    0,
    0,
  ).getTime();
}

export function formatDeadline(deadline: number, now = Date.now()) {
  const time = formatTimeOfDay(new Date(deadline).getHours(), new Date(deadline).getMinutes());
  const offset = calendarDayOffset(deadline, now);
  if (offset === 0) return `Today, ${time}`;
  if (offset === 1) return `Tomorrow, ${time}`;
  if (offset === -1) return `Yesterday, ${time}`;
  return `${formatShortDate(deadline)}, ${time}`;
}

export function formatDeadlineQuiet(deadline: number, now = Date.now()) {
  if (deadline >= now) return formatDeadline(deadline, now);
  const offset = calendarDayOffset(deadline, now);
  if (offset === 0) {
    return `Overdue, ${formatTimeOfDay(
      new Date(deadline).getHours(),
      new Date(deadline).getMinutes(),
    )}`;
  }
  return `Overdue since ${formatShortDate(deadline)}`;
}

export function deadlineHour(deadline: number | null) {
  return deadline ? new Date(deadline).getHours() : 18;
}
