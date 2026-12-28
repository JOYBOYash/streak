export type TaskStep = {
  id: string;
  title: string;
  done: boolean;
};

export type Task = {
  id: string;
  title: string;
  steps: TaskStep[];
  done: boolean;
  createdAt: number;
  completedAt: number | null;
  scheduledDate?: number | null;
  plannedMinutes?: number | null;
};

export type ChainBlockKind = 'task' | 'condition' | 'break';

export type ChainCondition = {
  thresholdMinutes: number;
  thenAction: 'next' | 'finish';
  elseAction: 'add_time' | 'break' | 'retry';
  elseMinutes: number;
  retryTarget?: 'current' | 'previous';
  retryStepIndex?: number | null;
};

export type ChainTask = {
  id: string;
  title: string;
  done: boolean;
  completedAt: number | null;
  deadline: number | null;
  minutes: SessionLength | null;
  kind?: ChainBlockKind;
  condition?: ChainCondition | null;
};

export type Chain = {
  id: string;
  title: string;
  tasks: ChainTask[];
  deadline: number | null;
  createdAt: number;
  completedAt: number | null;
  completedCount?: number;
};

export type ChainTaskInput = {
  id?: string;
  title: string;
  deadline: number | null;
  minutes?: SessionLength | null;
  done?: boolean;
  completedAt?: number | null;
  kind?: ChainBlockKind;
  condition?: ChainCondition | null;
};

export type ChainInput = {
  title: string;
  deadline: number | null;
  tasks: ChainTaskInput[];
};

export type Session = {
  id: string;
  taskId: string | null;
  taskTitle: string | null;
  chainId: string | null;
  chainTaskId: string | null;
  startedAt: number;
  endedAt: number;
  seconds: number;
  plannedMinutes: number;
  completed: boolean;
  note: string;
};

export type SessionLength = number;

export type ActiveSession = {
  targetKind: 'chain' | 'quick';
  title: string;
  taskId: string | null;
  chainId: string | null;
  chainTaskId: string | null;
  chainTitle: string | null;
  stepIndex: number;
  stepCount: number;
  stepsDone: number;
  deadline: number | null;
  chainDeadline: number | null;
  minutes: SessionLength | null;
  duration: SessionLength;
  bonusMinutes: number;
  startedAt: number;
  baseElapsed: number;
  runStartedAt: number | null;
};

export type Appearance = 'system' | 'light' | 'dark';

export type Settings = {
  appearance: Appearance;
  haptics: boolean;
  keepAwake: boolean;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  eveningReminderEnabled: boolean;
  eveningReminderHour: number;
  eveningReminderMinute: number;
  lastDuration: SessionLength;
  dailyGoalMinutes: number;
  goalDays: number[];
  checkInEnabled: boolean;
  /** Day-start ms when user tapped "Rough day? 5m" to lower today's goal without breaking streak. */
  badDayDate?: number | null;
  /** Day-start ms when user dismissed the tiny-goal bump suggestion (quiet for 7 days). */
  goalBumpDismissedAt?: number | null;
};

export type ChallengeCheckIn = {
  dayKey: string;
  dayNumber: number;
  completedAt: number;
  photoUri: string | null;
};

export type ChallengeState = {
  active: boolean;
  year: number;
  resolution: string;
  joinedAt: number;
  dismissedPrompt: boolean;
  checkIns: ChallengeCheckIn[];
};

export type PracticeState = {
  version: 2;
  onboarded: boolean;
  tasks: Task[];
  chains: Chain[];
  activeChainId: string | null;
  sessions: Session[];
  focusTaskId: string | null;
  activeSession: ActiveSession | null;
  settings: Settings;
  challenge?: ChallengeState | null;
};
