import type { IconName } from '@/components/Icon';
import type { SessionLength } from '@/store/types';

export type ChainTemplateStep = {
  title: string;
  minutes: SessionLength | null;
};

export type ChainTemplate = {
  id: string;
  title: string;
  icon: IconName;
  steps: ChainTemplateStep[];
};

export const CHAIN_TEMPLATES: ChainTemplate[] = [
  {
    id: 'morning',
    title: 'Morning',
    icon: 'sun',
    steps: [
      { title: 'Drink water & stretch', minutes: null },
      { title: 'Get ready', minutes: 15 },
      { title: 'Eat & pack up', minutes: 15 },
    ],
  },
  {
    id: 'study',
    title: 'Study',
    icon: 'book',
    steps: [
      { title: 'Pick one topic', minutes: null },
      { title: 'Read or practice', minutes: 25 },
      { title: 'Write a short summary', minutes: 15 },
    ],
  },
  {
    id: 'cleanup',
    title: 'Clean up',
    icon: 'sparkles',
    steps: [
      { title: 'Put away clothes & clutter', minutes: 15 },
      { title: 'Clear desk or table', minutes: 15 },
      { title: 'Trash & quick wipe', minutes: null },
    ],
  },
  {
    id: 'bedtime',
    title: 'Bedtime',
    icon: 'moon',
    steps: [
      { title: 'Set out tomorrow’s things', minutes: null },
      { title: 'Brush teeth & wash up', minutes: null },
      { title: 'Read or wind down', minutes: 15 },
    ],
  },
];

export function plannedChainMinutes(
  steps: { minutes: SessionLength | null }[],
): number {
  return steps.reduce((sum, step) => sum + (step.minutes ?? 0), 0);
}
