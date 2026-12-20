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

import { newId } from '@/lib/ids';
import { activeTasks } from '@/lib/selectors';
import type {
  Appearance,
  Chain,
  ChainInput,
  ChainTask,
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
  dailyGoalMinutes: 10,
};

const initialState: PracticeState = {
  version: 2,
  onboarded: false,
  tasks: [],
  chains: [],
  activeChainId: null,
  sessions: [],
  focusTaskId: null,
  settings: initialSettings,
};

type NewTaskInput = {
  title: string;
  steps: string[];
};

type StoreActions = {
  addTask: (input: NewTaskInput) => Task;
  updateTask: (id: string, patch: Partial<Pick<Task, 'title'>>) => void;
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
  addSession: (session: Omit<Session, 'id'>) => Session;
  completeOnboarding: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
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
  return value === 15 || value === 25 || value === 50 ? value : null;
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
    }))
    .filter((task) => task.title.length > 0);
}

function normalizeChainTasks(value: unknown): ChainTask[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((task) => {
      const done = readBoolean(task.done);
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
      };
    })
    .filter((task) => task.title.length > 0);
}

function normalizeChains(value: unknown): Chain[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((chain) => {
      const tasks = normalizeChainTasks(chain.tasks);
      const complete = tasks.length > 0 && tasks.every((task) => task.done);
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
    rawDuration === 15 || rawDuration === 25 || rawDuration === 50
      ? rawDuration
      : rawDuration === 90
        ? 50
        : 25;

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
      Math.max(5, Math.round(readNumber(value.dailyGoalMinutes, 10))),
    ),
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
    settings,
  };
}

function nextFocusTask(tasks: Task[]) {
  return activeTasks(tasks)[0]?.id ?? null;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PracticeState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const writeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    };

    setState((current) => ({
      ...current,
      tasks: [...current.tasks, task],
      focusTaskId: current.focusTaskId ?? task.id,
    }));
    return task;
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<Pick<Task, 'title'>>) => {
    setState((current) => ({
      ...current,
      tasks: current.tasks.map((task) => {
        if (task.id !== id) return task;
        const title = patch.title?.trim() ?? task.title;
        return { ...task, ...patch, title: title || task.title };
      }),
    }));
  }, []);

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
        }))
        .filter((task) => task.title.length > 0),
      deadline: input.deadline,
      createdAt: now,
      completedAt: null,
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
        }))
        .filter((task) => task.title.length > 0);

      const complete = tasks.length > 0 && tasks.every((task) => task.done);
      const chains = current.chains.map((chain) =>
        chain.id === id
          ? {
              ...chain,
              title: input.title.trim() || chain.title,
              tasks,
              deadline: input.deadline,
              completedAt: complete ? (chain.completedAt ?? Date.now()) : null,
            }
          : chain,
      );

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
      const chains = current.chains.map((item) =>
        item.id === chainId
          ? { ...item, tasks, completedAt: complete ? now : item.completedAt }
          : item,
      );
      const activeChainId =
        complete && current.activeChainId === chainId ? null : current.activeChainId;

      return { ...current, chains, activeChainId };
    });
  }, []);

  const addSession = useCallback((session: Omit<Session, 'id'>) => {
    const saved: Session = { ...session, id: newId('session') };
    setState((current) => ({
      ...current,
      sessions: [saved, ...current.sessions],
    }));
    return saved;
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

  const resetPractice = useCallback(() => {
    setState((current) => ({
      ...current,
      tasks: [],
      chains: [],
      activeChainId: null,
      sessions: [],
      focusTaskId: null,
    }));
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
      addSession,
      completeOnboarding,
      updateSettings,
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
      addSession,
      completeOnboarding,
      updateSettings,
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
