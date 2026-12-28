const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function startOfDay(value: number | Date) {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function addDays(value: number | Date, amount: number) {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount).getTime();
}

export function isSameDay(a: number | Date, b: number | Date) {
  return startOfDay(a) === startOfDay(b);
}

export function isToday(value: number | Date) {
  return isSameDay(value, Date.now());
}

export function startOfWeek(value: number | Date = Date.now()) {
  const date = new Date(value);
  const mondayOffset = (date.getDay() + 6) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - mondayOffset).getTime();
}

export function getWeekDays(value: number | Date = Date.now()) {
  const start = startOfWeek(value);
  return Array.from({ length: 7 }, (_, index) => {
    const ms = addDays(start, index);
    const date = new Date(ms);
    return {
      ms,
      date,
      initial: WEEKDAYS[date.getDay()][0],
      isToday: isToday(ms),
    };
  });
}

export function formatHeaderDate(value: number | Date = Date.now()) {
  const date = new Date(value);
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function formatWeekRange(value: number | Date = Date.now()) {
  const start = new Date(startOfWeek(value));
  const end = new Date(addDays(start, 6));
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()} to ${end.getDate()} ${MONTHS[start.getMonth()]}`;
  }
  return `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]} to ${end.getDate()} ${
    MONTHS_SHORT[end.getMonth()]
  }`;
}

export function formatTimeOfDay(hour: number, minute: number) {
  const suffix = hour >= 12 ? 'pm' : 'am';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function formatTimestampTime(value: number | Date) {
  const date = new Date(value);
  return formatTimeOfDay(date.getHours(), date.getMinutes());
}

export function formatSessionWhen(value: number | Date) {
  if (isToday(value)) {
    return `Today, ${formatTimestampTime(value)}`;
  }
  if (isSameDay(value, addDays(Date.now(), -1))) {
    return `Yesterday, ${formatTimestampTime(value)}`;
  }
  const date = new Date(value);
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}, ${formatTimestampTime(date)}`;
}

export function formatShortDate(value: number | Date) {
  const date = new Date(value);
  return `${WEEKDAYS_SHORT[date.getDay()]} ${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

export function formatMonthYear(year: number, monthIndex: number) {
  return `${MONTHS[monthIndex]} ${year}`;
}

export function shortMonthName(monthIndex: number) {
  return MONTHS_SHORT[monthIndex];
}

export function dayKey(value: number | Date) {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function calendarDayOffset(value: number, reference = Date.now()) {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round((startOfDay(value) - startOfDay(reference)) / oneDay);
}
