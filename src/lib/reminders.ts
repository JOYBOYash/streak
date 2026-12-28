import type { ReminderPlan } from './notifications';
import {
  activeChain,
  focusTask,
  nextChainTask,
  practiceStreak,
  todayGoal,
} from './selectors';
import type { PracticeState } from '@/store/types';

export function buildReminderPlan(state: PracticeState): ReminderPlan {
  const { settings } = state;
  const chain = activeChain(state);
  const step = chain ? nextChainTask(chain) : null;
  const quick = focusTask(state);
  const goal = todayGoal(state.sessions, settings.dailyGoalMinutes);
  const streak = practiceStreak(
    state.sessions,
    settings.dailyGoalMinutes,
    Date.now(),
    settings.goalDays,
  );

  return {
    morning: {
      enabled: settings.reminderEnabled,
      hour: settings.reminderHour,
      minute: settings.reminderMinute,
      stepTitle: step?.title ?? quick?.title ?? null,
      chainTitle: chain?.title ?? null,
      streak,
      sessionMinutes: step?.minutes ?? settings.lastDuration,
    },
    evening: {
      enabled: settings.eveningReminderEnabled,
      hour: settings.eveningReminderHour,
      minute: settings.eveningReminderMinute,
      goalMet: goal.met,
      minutesLeft: goal.remainingMinutes,
      goalMinutes: goal.goalMinutes,
      streak,
    },
  };
}
