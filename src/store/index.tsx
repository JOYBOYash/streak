import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { challengeYearFor, resolveDayNumberFor } from '@/lib/challenge';
import { dayKey, startOfDay } from '@/lib/date';
import { newId } from '@/lib/ids';
import { activeTasks } from '@/lib/selectors';
import type {
  ActiveSession,
  Appearance,
  Chain,
  ChainBlockKind,
  ChainCondition,
  ChainInput,
  ChainTask,
  ChallengeCheckIn,
  ChallengeState,
  PracticeState,
  Session,
  SessionLength,
  Settings,
  Task,
  TaskStep,
} from './types';

const STORAGE_KEY = 'streak.practice.v2';
const LEGACY_KEY = 'fallow.practice.v1';

const initialSettings: Settings = {
  appearance: 'system',
  haptics: true,
  keepAwake: true,
  reminderEnabled: false,
  reminderHour: 8,
  reminderMinute: 30,
  eveningReminderEnabled: false,
  eveningReminderHour: 20,
  eveningReminderMinute: 0,
  lastDuration: 25,
  dailyGoalMinutes: 5,
  goalDays: [0, 1, 2, 3, 4, 5, 6],
  checkInEnabled: false,
  badDayDate: null,
  goalBumpDismissedAt: null,
};

const initialState: PracticeState = {
  version: 2,
  onboarded: false,
  tasks: [],
  chains: [],
  activeChainId: null,
  sessions: [],
  focusTaskId: null,
  activeSession: null,
  settings: initialSettings,
  challenge: null,
};

type NewTaskInput = {
  title: string;
  steps: string[];
  scheduledDate?: number | null;
  plannedMinutes?: number | null;
};

type StoreActions = {
  addTask: (input: NewTaskInput) => Task;
  updateTask: (
    id: string,
    patch: Partial<Pick<Task, 'title' | 'scheduledDate' | 'plannedMinutes'>>,
  ) => void;
  deleteTask: (id: string) => void;
  setFocusTask: (id: string | null) => void;
  addStep: (taskId: string, title: string) => void;
  toggleStep: (taskId: string, stepId: string) => void;
  removeStep: (taskId: string, stepId: string) => void;
  toggleTaskDone: (taskId: string) => void;
  addChain: (input: ChainInput) => Chain;
  saveChain: (id: string, input: ChainInput) => void;
  deleteChain: (id: string) => void;
  setActiveChain: (id: string | null) => void;
  completeChainStep: (chainId: string, taskId: string) => void;
  toggleChainStep: (chainId: string, taskId: string) => void;
  repeatChain: (id: string, activate?: boolean) => void;
  convertTaskToChain: (
    taskId: string,
    activate?: boolean,
    titleOverride?: string,
  ) => Chain | null;
  addSession: (session: Omit<Session, 'id'>) => Session;
  setActiveSession: (session: ActiveSession | null) => void;
  completeOnboarding: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
  joinChallenge: (resolution: string) => void;
  dismissChallengePrompt: () => void;
  logChallengeCheckIn: (photoUri: string | null, dayMs?: number) => void;
  leaveChallenge: () => void;
  resetPractice: () => void;
};

type StoreValue = {
  state: PracticeState;
  hydrated: boolean;
  actions: StoreActions;
};

const StoreContext = createContext<StoreValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readString(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function readNumber(value: unknown, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function readBoolean(value: unknown, fallback = false) {
  return typeof value === 'boolean' ? value : fallback;
}

function readDeadline(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function readSessionLength(value: unknown): SessionLength | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  return rounded >= 1 && rounded <= 120 ? rounded : null;
}

function normalizeActiveSession(value: unknown): ActiveSession | null {
  if (!isRecord(value)) return null;
  const title = readString(value.title).trim();
  const duration = readSessionLength(value.duration);
  const startedAt = readNumber(value.startedAt, 0);
  if (!title || !duration || startedAt <= 0) return null;

  return {
    targetKind: value.targetKind === 'chain' ? 'chain' : 'quick',
    title,
    taskId: typeof value.taskId === 'string' ? value.taskId : null,
    chainId: typeof value.chainId === 'string' ? value.chainId : null,
    chainTaskId: typeof value.chainTaskId === 'string' ? value.chainTaskId : null,
    chainTitle: typeof value.chainTitle === 'string' ? value.chainTitle : null,
    stepIndex: Math.max(0, Math.floor(readNumber(value.stepIndex, 0))),
    stepCount: Math.max(0, Math.floor(readNumber(value.stepCount, 0))),
    stepsDone: Math.max(0, Math.floor(readNumber(value.stepsDone, 0))),
    deadline: readDeadline(value.deadline),
    chainDeadline: readDeadline(value.chainDeadline),
    minutes: readSessionLength(value.minutes),
    duration,
    bonusMinutes: Math.max(0, Math.floor(readNumber(value.bonusMinutes, 0))),
    startedAt,
    baseElapsed: Math.max(0, readNumber(value.baseElapsed, 0)),
    runStartedAt:
      typeof value.runStartedAt === 'number' && Number.isFinite(value.runStartedAt)
        ? value.runStartedAt
        : null,
  };
}

function normalizeSteps(value: unknown): TaskStep[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((step) => ({
      id: readString(step.id, newId('step')),
      title: readString(step.title).trim(),
      done: readBoolean(step.done),
    }))
    .filter((step) => step.title.length > 0);
}

function normalizeTasks(value: unknown): Task[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((task) => ({
      id: readString(task.id, newId('task')),
      title: readString(task.title).trim(),
      steps: normalizeSteps(task.steps),
      done: readBoolean(task.done),
      createdAt: readNumber(task.createdAt, Date.now()),
      completedAt:
        typeof task.completedAt === 'number' && Number.isFinite(task.completedAt)
          ? task.completedAt
          : null,
      scheduledDate: readDeadline(task.scheduledDate),
      plannedMinutes: readSessionLength(task.plannedMinutes),
    }))
    .filter((task) => task.title.length > 0);
}

function normalizeCondition(value: unknown): ChainCondition | null {
  if (!isRecord(value)) return null;
  const threshold = Math.min(120, Math.max(1, Math.round(readNumber(value.thresholdMinutes, 30))));
  const thenAction: ChainCondition['thenAction'] =
    value.thenAction === 'finish' ? 'finish' : 'next';
  const elseAction: ChainCondition['elseAction'] =
    value.elseAction === 'break' || value.elseAction === 'retry'
      ? value.elseAction
      : 'add_time';
  const elseMinutes = Math.min(
    120,
    Math.max(1, Math.round(readNumber(value.elseMinutes, 15))),
  );
  const retryTarget: ChainCondition['retryTarget'] =
    value.retryTarget === 'previous' ? 'previous' : 'current';
  const retryStepIndex =
    typeof value.retryStepIndex === 'number' &&
    Number.isInteger(value.retryStepIndex) &&
    value.retryStepIndex >= 0
      ? value.retryStepIndex
      : null;
  return {
    thresholdMinutes: threshold,
    thenAction,
    elseAction,
    elseMinutes,
    retryTarget,
    retryStepIndex,
  };
}

function normalizeGoalDays(value: unknown): number[] {
  if (!Array.isArray(value)) return [0, 1, 2, 3, 4, 5, 6];
  const unique = Array.from(
    new Set(
      value.filter(
        (item): item is number =>
          typeof item === 'number' && Number.isInteger(item) && item >= 0 && item <= 6,
      ),
    ),
  ).sort((a, b) => a - b);
  return unique.length > 0 ? unique : [0, 1, 2, 3, 4, 5, 6];
}

function normalizeBlockKind(value: unknown): ChainBlockKind {
  if (value === 'condition' || value === 'break') return value;
  return 'task';
}

function normalizeChainTasks(value: unknown): ChainTask[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((task) => {
      const done = readBoolean(task.done);
      const kind = normalizeBlockKind(task.kind);
      const condition = kind === 'condition' ? normalizeCondition(task.condition) : null;
      return {
        id: readString(task.id, newId('chain-step')),
        title: readString(task.title).trim(),
        done,
        completedAt:
          done && typeof task.completedAt === 'number' && Number.isFinite(task.completedAt)
            ? task.completedAt
            : null,
        deadline: readDeadline(task.deadline),
        minutes: readSessionLength(task.minutes),
        kind,
        condition,
      };
    })
    .filter((task) => task.title.length > 0 || task.kind === 'condition');
}

function normalizeChains(value: unknown): Chain[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((chain) => {
      const tasks = normalizeChainTasks(chain.tasks);
      const complete = tasks.length > 0 && tasks.every((task) => task.done);
      const rawCount =
        typeof chain.completedCount === 'number' && Number.isFinite(chain.completedCount)
          ? Math.max(0, Math.floor(chain.completedCount))
          : null;
      return {
        id: readString(chain.id, newId('chain')),
        title: readString(chain.title).trim(),
        tasks,
        deadline: readDeadline(chain.deadline),
        createdAt: readNumber(chain.createdAt, Date.now()),
        completedAt: complete
          ? typeof chain.completedAt === 'number' && Number.isFinite(chain.completedAt)
            ? chain.completedAt
            : Date.now()
          : null,
        completedCount: rawCount ?? (complete ? 1 : 0),
      };
    })
    .filter((chain) => chain.title.length > 0);
}

function normalizeSessions(value: unknown): Session[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((session) => ({
      id: readString(session.id, newId('session')),
      taskId: typeof session.taskId === 'string' ? session.taskId : null,
      taskTitle: typeof session.taskTitle === 'string' ? session.taskTitle : null,
      chainId: typeof session.chainId === 'string' ? session.chainId : null,
      chainTaskId: typeof session.chainTaskId === 'string' ? session.chainTaskId : null,
      startedAt: readNumber(session.startedAt, Date.now()),
      endedAt: readNumber(session.endedAt, Date.now()),
      seconds: Math.max(0, readNumber(session.seconds)),
      plannedMinutes: readNumber(session.plannedMinutes, 25),
      completed: readBoolean(session.completed),
      note: readString(session.note),
    }))
    .filter((session) => session.seconds > 0);
}

function normalizeSettings(value: unknown): Settings {
  if (!isRecord(value)) return initialSettings;
  const rawDuration = readNumber(value.lastDuration, 25);
  const lastDuration: SessionLength =
    readSessionLength(rawDuration) ?? (rawDuration === 90 ? 50 : 25);

  const appearance: Appearance =
    value.appearance === 'light' || value.appearance === 'dark' ? value.appearance : 'system';

  return {
    appearance,
    haptics: readBoolean(value.haptics, true),
    keepAwake: readBoolean(value.keepAwake, true),
    reminderEnabled: readBoolean(value.reminderEnabled, false),
    reminderHour: Math.min(23, Math.max(0, readNumber(value.reminderHour, 8))),
    reminderMinute: Math.min(59, Math.max(0, readNumber(value.reminderMinute, 30))),
    eveningReminderEnabled: readBoolean(value.eveningReminderEnabled, false),
    eveningReminderHour: Math.min(23, Math.max(0, readNumber(value.eveningReminderHour, 20))),
    eveningReminderMinute: Math.min(59, Math.max(0, readNumber(value.eveningReminderMinute, 0))),
    lastDuration,
    dailyGoalMinutes: Math.min(
      120,
      Math.max(5, Math.round(readNumber(value.dailyGoalMinutes, 5))),
    ),
    goalDays: normalizeGoalDays(value.goalDays),
    checkInEnabled: readBoolean(value.checkInEnabled, false),
    badDayDate:
      typeof value.badDayDate === 'number' && Number.isFinite(value.badDayDate)
        ? value.badDayDate
        : null,
    goalBumpDismissedAt:
      typeof value.goalBumpDismissedAt === 'number' && Number.isFinite(value.goalBumpDismissedAt)
        ? value.goalBumpDismissedAt
        : null,
  };
}

function normalizeChallenge(value: unknown): ChallengeState | null {
  if (!isRecord(value)) return null;
  const rawCheckIns = Array.isArray(value.checkIns) ? value.checkIns : [];
  const byDayKey = new Map<string, ChallengeCheckIn>();
  for (const item of rawCheckIns) {
    if (!isRecord(item)) continue;
    const key = readString(item.dayKey).trim();
    if (!key) continue;
    const dayNumber = Math.min(21, Math.max(1, Math.round(readNumber(item.dayNumber, 1))));
    const completedAt = readNumber(item.completedAt, Date.now());
    const photoUri = typeof item.photoUri === 'string' && item.photoUri.length > 0 ? item.photoUri : null;
    byDayKey.set(key, { dayKey: key, dayNumber, completedAt, photoUri });
  }
  const checkIns = [...byDayKey.values()].sort((a, b) => a.completedAt - b.completedAt);
  const year = Math.round(readNumber(value.year, challengeYearFor()));
  const resolution = readString(value.resolution).trim();
  const active = readBoolean(value.active) && resolution.length > 0;
  return {
    active,
    year,
    resolution,
    joinedAt: readNumber(value.joinedAt, Date.now()),
    dismissedPrompt: readBoolean(value.dismissedPrompt),
    checkIns,
  };
}

function normalizeState(value: unknown): PracticeState {
  if (!isRecord(value)) return initialState;

  const tasks = normalizeTasks(value.tasks);
  const chains = normalizeChains(value.chains);
  const settings = normalizeSettings(value.settings);
  let focusTaskId = typeof value.focusTaskId === 'string' ? value.focusTaskId : null;
  if (!tasks.some((task) => task.id === focusTaskId && !task.done)) {
    focusTaskId = activeTasks(tasks)[0]?.id ?? null;
  }

  let activeChainId = typeof value.activeChainId === 'string' ? value.activeChainId : null;
  if (!chains.some((chain) => chain.id === activeChainId && chain.completedAt === null)) {
    activeChainId = null;
  }

  return {
    version: 2,
    onboarded: readBoolean(value.onboarded),
    tasks,
    chains,
    activeChainId,
    sessions: normalizeSessions(value.sessions),
    focusTaskId,
    activeSession: normalizeActiveSession(value.activeSession),
    settings,
    challenge: normalizeChallenge(value.challenge),
  };
}

function nextFocusTask(tasks: Task[]) {
  return activeTasks(tasks)[0]?.id ?? null;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PracticeState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const writeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          if (active) setState(normalizeState(JSON.parse(raw)));
        } else {
          const legacy = await AsyncStorage.getItem(LEGACY_KEY);
          if (legacy) {
            const migrated = normalizeState(JSON.parse(legacy));
            if (active) setState(migrated);
            AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(migrated)).catch(() => {
              // The next save will try again.
            });
          }
        }
      } catch {
        // A malformed local file should never keep the app from opening.
      } finally {
        if (active) setHydrated(true);
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (writeTimer.current) clearTimeout(writeTimer.current);
    writeTimer.current = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {
        // Persistence is best-effort; the in-memory practice stays usable.
      });
    }, 180);
    return () => {
      if (writeTimer.current) clearTimeout(writeTimer.current);
    };
  }, [state, hydrated]);

  const addTask = useCallback((input: NewTaskInput) => {
    const now = Date.now();
    const todayStart = startOfDay(now);
    const normalizedSchedule =
      typeof input.scheduledDate === 'number' && startOfDay(input.scheduledDate) >= todayStart
        ? startOfDay(input.scheduledDate)
        : null;
    const task: Task = {
      id: newId('task'),
      title: input.title.trim(),
      steps: input.steps
        .map((title) => title.trim())
        .filter(Boolean)
        .map((title) => ({ id: newId('step'), title, done: false })),
      done: false,
      createdAt: now,
      completedAt: null,
      scheduledDate: normalizedSchedule,
      plannedMinutes: input.plannedMinutes ?? null,
    };

    setState((current) => {
      const isFuture =
        typeof task.scheduledDate === 'number' &&
        startOfDay(task.scheduledDate) > todayStart;
      return {
        ...current,
        tasks: [...current.tasks, task],
        focusTaskId: isFuture ? current.focusTaskId : (current.focusTaskId ?? task.id),
      };
    });
    return task;
  }, []);

  const updateTask = useCallback(
    (
      id: string,
      patch: Partial<Pick<Task, 'title' | 'scheduledDate' | 'plannedMinutes'>>,
    ) => {
      const todayStart = startOfDay(Date.now());
      setState((current) => ({
        ...current,
        tasks: current.tasks.map((task) => {
          if (task.id !== id) return task;
          const title = patch.title?.trim() ?? task.title;
          let scheduledDate = task.scheduledDate;
          if ('scheduledDate' in patch) {
            if (patch.scheduledDate === null || patch.scheduledDate === undefined) {
              scheduledDate = null;
            } else if (startOfDay(patch.scheduledDate) >= todayStart) {
              scheduledDate = startOfDay(patch.scheduledDate);
            }
          }
          return { ...task, ...patch, scheduledDate, title: title || task.title };
        }),
      }));
    },
    [],
  );

  const deleteTask = useCallback((id: string) => {
    setState((current) => {
      const tasks = current.tasks.filter((task) => task.id !== id);
      return {
        ...current,
        tasks,
        focusTaskId:
          current.focusTaskId === id ? nextFocusTask(tasks) : current.focusTaskId,
      };
    });
  }, []);

  const setFocusTask = useCallback((id: string | null) => {
    setState((current) => {
      if (id === null) return { ...current, focusTaskId: null };
      const task = current.tasks.find((item) => item.id === id && !item.done);
      return task ? { ...current, focusTaskId: task.id } : current;
    });
  }, []);

  const addStep = useCallback((taskId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setState((current) => ({
      ...current,
      tasks: current.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              steps: [...task.steps, { id: newId('step'), title: trimmed, done: false }],
            }
          : task,
      ),
    }));
  }, []);

  const toggleStep = useCallback((taskId: string, stepId: string) => {
    setState((current) => ({
      ...current,
      tasks: current.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              steps: task.steps.map((step) =>
                step.id === stepId ? { ...step, done: !step.done } : step,
              ),
            }
          : task,
      ),
    }));
  }, []);

  const removeStep = useCallback((taskId: string, stepId: string) => {
    setState((current) => ({
      ...current,
      tasks: current.tasks.map((task) =>
        task.id === taskId
          ? { ...task, steps: task.steps.filter((step) => step.id !== stepId) }
          : task,
      ),
    }));
  }, []);

  const toggleTaskDone = useCallback((taskId: string) => {
    setState((current) => {
      const task = current.tasks.find((item) => item.id === taskId);
      if (!task) return current;
      const willBeDone = !task.done;
      const tasks = current.tasks.map((item) =>
        item.id === taskId
          ? {
              ...item,
              done: willBeDone,
              completedAt: willBeDone ? Date.now() : null,
            }
          : item,
      );

      let focusTaskId = current.focusTaskId;
      if (willBeDone && focusTaskId === taskId) {
        focusTaskId = nextFocusTask(tasks);
      } else if (!willBeDone && focusTaskId === null) {
        focusTaskId = taskId;
      }

      return { ...current, tasks, focusTaskId };
    });
  }, []);

  const addChain = useCallback((input: ChainInput) => {
    const now = Date.now();
    const chain: Chain = {
      id: newId('chain'),
      title: input.title.trim(),
      tasks: input.tasks
        .map((task) => ({
          id: task.id ?? newId('chain-step'),
          title: task.title.trim(),
          done: task.done ?? false,
          completedAt: task.done ? (task.completedAt ?? now) : null,
          deadline: task.deadline,
          minutes: task.minutes ?? null,
          kind: task.kind ?? 'task',
          condition: task.kind === 'condition' ? (task.condition ?? null) : null,
        }))
        .filter((task) => task.title.length > 0 || task.kind === 'condition'),
      deadline: input.deadline,
      createdAt: now,
      completedAt: null,
      completedCount: 0,
    };

    setState((current) => ({
      ...current,
      chains: [...current.chains, chain],
      activeChainId: current.activeChainId ?? chain.id,
    }));
    return chain;
  }, []);

  const saveChain = useCallback((id: string, input: ChainInput) => {
    setState((current) => {
      const existing = current.chains.find((chain) => chain.id === id);
      if (!existing) return current;

      const tasks: ChainTask[] = input.tasks
        .map((task) => ({
          id: task.id ?? newId('chain-step'),
          title: task.title.trim(),
          done: task.done ?? false,
          completedAt: task.done ? (task.completedAt ?? Date.now()) : null,
          deadline: task.deadline,
          minutes: task.minutes ?? null,
          kind: task.kind ?? 'task',
          condition: task.kind === 'condition' ? (task.condition ?? null) : null,
        }))
        .filter((task) => task.title.length > 0 || task.kind === 'condition');

      const complete = tasks.length > 0 && tasks.every((task) => task.done);
      const chains = current.chains.map((chain) => {
        if (chain.id !== id) return chain;
        const wasComplete = chain.completedAt !== null;
        const prevCount = chain.completedCount ?? (wasComplete ? 1 : 0);
        return {
          ...chain,
          title: input.title.trim() || chain.title,
          tasks,
          deadline: input.deadline,
          completedAt: complete ? (chain.completedAt ?? Date.now()) : null,
          completedCount:
            complete && !wasComplete
              ? prevCount + 1
              : !complete && wasComplete
                ? Math.max(0, prevCount - 1)
                : prevCount,
        };
      });

      let activeChainId = current.activeChainId;
      if (activeChainId === id && complete) {
        activeChainId = null;
      }

      return { ...current, chains, activeChainId };
    });
  }, []);

  const deleteChain = useCallback((id: string) => {
    setState((current) => {
      const chains = current.chains.filter((chain) => chain.id !== id);
      return {
        ...current,
        chains,
        activeChainId: current.activeChainId === id ? null : current.activeChainId,
      };
    });
  }, []);

  const setActiveChain = useCallback((id: string | null) => {
    setState((current) => {
      if (id === null) return { ...current, activeChainId: null };
      const chain = current.chains.find(
        (item) => item.id === id && item.completedAt === null,
      );
      return chain ? { ...current, activeChainId: chain.id } : current;
    });
  }, []);

  const completeChainStep = useCallback((chainId: string, taskId: string) => {
    setState((current) => {
      const chain = current.chains.find((item) => item.id === chainId);
      if (!chain) return current;
      const task = chain.tasks.find((item) => item.id === taskId);
      if (!task || task.done) return current;

      const now = Date.now();
      const tasks = chain.tasks.map((item) =>
        item.id === taskId
          ? { ...item, done: true, completedAt: now }
          : item,
      );
      const complete = tasks.every((item) => item.done);
      const wasComplete = chain.completedAt !== null;
      const prevCount = chain.completedCount ?? (wasComplete ? 1 : 0);
      const chains = current.chains.map((item) =>
        item.id === chainId
          ? {
              ...item,
              tasks,
              completedAt: complete ? now : item.completedAt,
              completedCount: complete && !wasComplete ? prevCount + 1 : prevCount,
            }
          : item,
      );
      const activeChainId =
        complete && current.activeChainId === chainId ? null : current.activeChainId;

      return { ...current, chains, activeChainId };
    });
  }, []);

  const toggleChainStep = useCallback((chainId: string, taskId: string) => {
    setState((current) => {
      const chain = current.chains.find((item) => item.id === chainId);
      if (!chain) return current;
      const task = chain.tasks.find((item) => item.id === taskId);
      if (!task) return current;

      const now = Date.now();
      const willBeDone = !task.done;
      const tasks = chain.tasks.map((item) =>
        item.id === taskId
          ? { ...item, done: willBeDone, completedAt: willBeDone ? now : null }
          : item,
      );
      const complete = tasks.length > 0 && tasks.every((item) => item.done);
      const wasComplete = chain.completedAt !== null;
      const prevCount = chain.completedCount ?? (wasComplete ? 1 : 0);
      const completedCount =
        complete && !wasComplete
          ? prevCount + 1
          : !complete && wasComplete
            ? Math.max(0, prevCount - 1)
            : prevCount;

      const chains = current.chains.map((item) =>
        item.id === chainId
          ? {
              ...item,
              tasks,
              completedAt: complete ? (item.completedAt ?? now) : null,
              completedCount,
            }
          : item,
      );
      const activeChainId =
        complete && current.activeChainId === chainId ? null : current.activeChainId;

      return { ...current, chains, activeChainId };
    });
  }, []);

  const repeatChain = useCallback((id: string, activate = true) => {
    setState((current) => {
      const existing = current.chains.find((item) => item.id === id);
      if (!existing) return current;

      const chains = current.chains.map((item) =>
        item.id === id
          ? {
              ...item,
              tasks: item.tasks.map((task) => ({
                ...task,
                done: false,
                completedAt: null,
              })),
              completedAt: null,
            }
          : item,
      );

      return {
        ...current,
        chains,
        activeChainId: activate ? id : current.activeChainId,
      };
    });
  }, []);

  const convertTaskToChain = useCallback(
    (taskId: string, activate = false, titleOverride?: string): Chain | null => {
      const task = stateRef.current.tasks.find((item) => item.id === taskId);
      if (!task) return null;

      const resolvedTitle = titleOverride?.trim() || task.title;
      const now = Date.now();
      const steps: ChainTask[] =
        task.steps.length > 0
          ? task.steps.map((step) => ({
              id: newId('chain-step'),
              title: step.title,
              done: step.done,
              completedAt: step.done ? now : null,
              deadline: null,
              minutes: null,
            }))
          : [
              {
                id: newId('chain-step'),
                title: resolvedTitle,
                done: false,
                completedAt: null,
                deadline: null,
                minutes: null,
              },
            ];

      const complete = steps.length > 0 && steps.every((item) => item.done);
      const chain: Chain = {
        id: newId('chain'),
        title: resolvedTitle,
        tasks: steps,
        deadline: null,
        createdAt: now,
        completedAt: complete ? now : null,
        completedCount: complete ? 1 : 0,
      };

      setState((current) => {
        if (!current.tasks.some((item) => item.id === taskId)) return current;
        const tasks = current.tasks.filter((item) => item.id !== taskId);
        const focusTaskId =
          current.focusTaskId === taskId ? nextFocusTask(tasks) : current.focusTaskId;

        return {
          ...current,
          tasks,
          focusTaskId,
          chains: [...current.chains, chain],
          activeChainId: activate
            ? chain.id
            : (current.activeChainId ?? (complete ? null : chain.id)),
        };
      });

      return chain;
    },
    [],
  );

  const addSession = useCallback((session: Omit<Session, 'id'>) => {
    const saved: Session = { ...session, id: newId('session') };
    setState((current) => ({
      ...current,
      sessions: [saved, ...current.sessions],
    }));
    return saved;
  }, []);

  const setActiveSession = useCallback((session: ActiveSession | null) => {
    setState((current) => ({
      ...current,
      activeSession: session,
    }));
  }, []);

  const completeOnboarding = useCallback(() => {
    setState((current) => ({ ...current, onboarded: true }));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((current) => ({
      ...current,
      settings: { ...current.settings, ...patch },
    }));
  }, []);

  const joinChallenge = useCallback((resolution: string) => {
    const trimmed = resolution.trim();
    if (!trimmed) return;
    const now = Date.now();
    setState((current) => {
      const existing = current.challenge;
      return {
        ...current,
        challenge: {
          active: true,
          year: existing?.year ?? challengeYearFor(now),
          resolution: trimmed,
          joinedAt: existing?.joinedAt ?? now,
          dismissedPrompt: true,
          checkIns: existing?.checkIns ?? [],
        },
      };
    });
  }, []);

  const dismissChallengePrompt = useCallback(() => {
    const now = Date.now();
    setState((current) => {
      const existing = current.challenge;
      return {
        ...current,
        challenge: {
          active: existing?.active ?? false,
          year: existing?.year ?? challengeYearFor(now),
          resolution: existing?.resolution ?? '',
          joinedAt: existing?.joinedAt ?? now,
          dismissedPrompt: true,
          checkIns: existing?.checkIns ?? [],
        },
      };
    });
  }, []);

  const logChallengeCheckIn = useCallback((photoUri: string | null, dayMs = Date.now()) => {
    const key = dayKey(dayMs);
    setState((current) => {
      const existing = current.challenge;
      if (!existing || !existing.active) return current;
      const dayNumber = resolveDayNumberFor(existing, dayMs);
      const entry: ChallengeCheckIn = {
        dayKey: key,
        dayNumber,
        completedAt: dayMs,
        photoUri,
      };
      const filtered = existing.checkIns.filter((item) => item.dayKey !== key);
      return {
        ...current,
        challenge: {
          ...existing,
          checkIns: [...filtered, entry].sort((a, b) => a.completedAt - b.completedAt),
        },
      };
    });
  }, []);

  const leaveChallenge = useCallback(() => {
    const now = Date.now();
    setState((current) => ({
      ...current,
      challenge: {
        active: false,
        year: challengeYearFor(now),
        resolution: '',
        joinedAt: now,
        dismissedPrompt: true,
        checkIns: [],
      },
    }));
  }, []);

  const resetPractice = useCallback(() => {
    void AsyncStorage.multiRemove([STORAGE_KEY, LEGACY_KEY]).catch(() => {});
    setState({
      ...initialState,
      onboarded: false,
      tasks: [],
      chains: [],
      activeChainId: null,
      sessions: [],
      focusTaskId: null,
      activeSession: null,
      challenge: null,
      settings: {
        ...initialSettings,
        goalDays: [...initialSettings.goalDays],
      },
    });
  }, []);

  const actions = useMemo(
    () => ({
      addTask,
      updateTask,
      deleteTask,
      setFocusTask,
      addStep,
      toggleStep,
      removeStep,
      toggleTaskDone,
      addChain,
      saveChain,
      deleteChain,
      setActiveChain,
      completeChainStep,
      toggleChainStep,
      repeatChain,
      convertTaskToChain,
      addSession,
      setActiveSession,
      completeOnboarding,
      updateSettings,
      joinChallenge,
      dismissChallengePrompt,
      logChallengeCheckIn,
      leaveChallenge,
      resetPractice,
    }),
    [
      addTask,
      updateTask,
      deleteTask,
      setFocusTask,
      addStep,
      toggleStep,
      removeStep,
      toggleTaskDone,
      addChain,
      saveChain,
      deleteChain,
      setActiveChain,
      completeChainStep,
      toggleChainStep,
      repeatChain,
      convertTaskToChain,
      addSession,
      setActiveSession,
      completeOnboarding,
      updateSettings,
      joinChallenge,
      dismissChallengePrompt,
      logChallengeCheckIn,
      leaveChallenge,
      resetPractice,
    ],
  );

  const value = useMemo(
    () => ({ state, hydrated, actions }),
    [state, hydrated, actions],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) {
    throw new Error('useStore must be used within StoreProvider');
  }
  return value;
}
