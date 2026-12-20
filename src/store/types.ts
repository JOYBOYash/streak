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
};

export type ChainTask = {
  id: string;
  title: string;
  done: boolean;
  completedAt: number | null;
  deadline: number | null;
  minutes: SessionLength | null;
};

export type Chain = {
  id: string;
  title: string;
  tasks: ChainTask[];
  deadline: number | null;
  createdAt: number;
  completedAt: number | null;
};

export type ChainTaskInput = {
  id?: string;
  title: string;
  deadline: number | null;
  minutes?: SessionLength | null;
  done?: boolean;
  completedAt?: number | null;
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

export type SessionLength = 15 | 25 | 50;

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
};

export type PracticeState = {
  version: 2;
  onboarded: boolean;
  tasks: Task[];
  chains: Chain[];
  activeChainId: string | null;
  sessions: Session[];
  focusTaskId: string | null;
  settings: Settings;
};
