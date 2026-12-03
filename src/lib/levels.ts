export type Level = {
  index: number;
  number: number;
  name: string;
  minMinutes: number;
  nextMinutes: number | null;
  nextName: string | null;
  progress: number;
  remainingMinutes: number;
};

const LEVELS = [
  { name: 'Start', minMinutes: 0 },
  { name: 'Steady', minMinutes: 60 },
  { name: 'Sharp', minMinutes: 180 },
  { name: 'Focused', minMinutes: 420 },
  { name: 'Deep', minMinutes: 900 },
  { name: 'Legend', minMinutes: 1800 },
] as const;

export function levelFor(totalSeconds: number): Level {
  const minutes = Math.max(0, totalSeconds / 60);
  let index = 0;

  for (let i = 0; i < LEVELS.length; i += 1) {
    if (minutes >= LEVELS[i].minMinutes) {
      index = i;
    }
  }

  const current = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  const progress = next
    ? Math.min(
        1,
        Math.max(
          0,
          (minutes - current.minMinutes) / (next.minMinutes - current.minMinutes),
        ),
      )
    : 1;

  return {
    index,
    number: index + 1,
    name: current.name,
    minMinutes: current.minMinutes,
    nextMinutes: next?.minMinutes ?? null,
    nextName: next?.name ?? null,
    progress,
    remainingMinutes: next ? Math.max(0, Math.ceil(next.minMinutes - minutes)) : 0,
  };
}

export function hasLeveledUp(beforeSeconds: number, afterSeconds: number) {
  return levelFor(afterSeconds).index > levelFor(beforeSeconds).index;
}
