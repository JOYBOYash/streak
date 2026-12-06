export type StreakWidgetProps = {
  hasStep: boolean;
  isChain: boolean;
  chainTitle: string;
  stepTitle: string;
  stepIndex: number;
  stepCount: number;
  stepsDone: number;
  progress: number;
  streak: number;
  minutesToday: number;
  goalMinutes: number;
  goalMet: boolean;
};

export const initialWidgetProps: StreakWidgetProps = {
  hasStep: false,
  isChain: false,
  chainTitle: '',
  stepTitle: '',
  stepIndex: 0,
  stepCount: 0,
  stepsDone: 0,
  progress: 0,
  streak: 0,
  minutesToday: 0,
  goalMinutes: 10,
  goalMet: false,
};
