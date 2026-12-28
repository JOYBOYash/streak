import { Platform } from 'react-native';

import type { PracticeState } from '@/store/types';
import StreakWidget from '@/widgets/StreakWidget';
import StreakTicketWidget from '@/widgets/StreakTicketWidget';

import type { StreakWidgetProps } from '@/widgets/StreakWidget.types';
import {
  activeChain,
  chainProgress,
  chainTasksDone,
  focusTask,
  nextChainTask,
  practiceStreak,
  todayGoal,
} from './selectors';

export function buildWidgetProps(state: PracticeState): StreakWidgetProps {
  const chain = activeChain(state);
  const chainStep = chain ? nextChainTask(chain) : null;
  const quick = focusTask(state);
  const goal = todayGoal(state.sessions, state.settings.dailyGoalMinutes);
  const streak = practiceStreak(
    state.sessions,
    state.settings.dailyGoalMinutes,
    Date.now(),
    state.settings.goalDays,
  );

  const stepTitle = chainStep?.title ?? quick?.title ?? '';
  const stepCount = chain ? chain.tasks.length : 0;
  const stepIndex = chain
    ? chain.tasks.findIndex((task) => task.id === chainStep?.id) + 1
    : 0;
  const stepsDone = chain ? chainTasksDone(chain) : 0;

  const progress = chain
    ? chainProgress(chain)
    : goal.goalMinutes > 0
      ? goal.progress
      : 0;

  return {
    hasStep: stepTitle.length > 0,
    isChain: chain !== null,
    chainTitle: chain?.title ?? (quick ? 'One thing' : ''),
    stepTitle,
    stepIndex,
    stepCount,
    stepsDone,
    progress,
    streak,
    minutesToday: goal.minutes,
    goalMinutes: goal.goalMinutes,
    goalMet: goal.met,
  };
}

export function syncWidget(state: PracticeState) {
  if (Platform.OS === 'web') return;

  const payload = buildWidgetProps(state);
  try {
    StreakWidget.updateSnapshot(payload);
  } catch {
    // Widgets need a native build. The app still works without one.
  }
  try {
    StreakTicketWidget.updateSnapshot(payload);
  } catch {
    // Widgets need a native build. The app still works without one.
  }
}
