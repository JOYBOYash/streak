import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL_ID = 'reminders';
const MORNING_KIND = 'streak-morning';
const EVENING_KIND = 'streak-evening';
const SESSION_END_ID = 'streak-session-end';
const REMINDER_KINDS = new Set([MORNING_KIND, EVENING_KIND, 'daily-streak-reminder']);

export type ReminderPlan = {
  morning: {
    enabled: boolean;
    hour: number;
    minute: number;
    stepTitle: string | null;
    chainTitle: string | null;
    streak: number;
    sessionMinutes: number;
  };
  evening: {
    enabled: boolean;
    hour: number;
    minute: number;
    goalMet: boolean;
    minutesLeft: number;
    goalMinutes: number;
    streak: number;
  };
};

export function configureNotificationHandler() {
  if (Platform.OS === 'web') return;
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Reminders',
    description: 'Daily start and evening goal reminders.',
    importance: AndroidImportance.DEFAULT,
    sound: 'default',
    showBadge: false,
    enableVibrate: true,
    vibrationPattern: [0, 180, 120, 180],
    lightColor: '#8e8e8e',
  });
}

export async function ensureNotificationPermission() {
  if (Platform.OS === 'web') return false;
  try {
    await ensureChannel();
    const current = await getPermissionsAsync();
    if (current.granted) return true;

    const requested = await requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: false,
        allowSound: true,
      },
    });
    return requested.granted || requested.ios?.status === IosAuthorizationStatus.PROVISIONAL;
  } catch {
    return false;
  }
}

function truncate(value: string, length: number) {
  return value.length > length ? `${value.slice(0, length - 1).trimEnd()}…` : value;
}

export async function cancelReminders() {
  if (Platform.OS === 'web') return;
  try {
    const scheduled = await getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((request) => {
          const kind = request.content.data?.kind;
          return (
            (typeof kind === 'string' && REMINDER_KINDS.has(kind)) ||
            REMINDER_KINDS.has(request.identifier)
          );
        })
        .map((request) => cancelScheduledNotificationAsync(request.identifier)),
    );
  } catch {
    // Nothing to cancel.
  }
}

function morningContent(plan: ReminderPlan['morning']) {
  if (plan.stepTitle) {
    const chain = plan.chainTitle ? `${truncate(plan.chainTitle, 34)} · ` : '';
    return {
      title: `Next: ${truncate(plan.stepTitle, 46)}`,
      body: `${chain}${plan.sessionMinutes} min timer ready.`,
    };
  }

  return {
    title: plan.streak > 1 ? `${plan.streak}-day streak.` : 'Time to start.',
    body:
      plan.streak > 1
        ? 'Pick one task to keep the streak.'
        : 'Pick one task and start the timer.',
  };
}

function eveningContent(plan: ReminderPlan['evening']) {
  const minutes = Math.max(1, plan.minutesLeft);
  return {
    title: plan.streak > 1 ? `Keep your ${plan.streak}-day streak.` : 'Goal still open.',
    body: `${minutes} min left today.`,
  };
}

export async function syncReminders(plan: ReminderPlan) {
  if (Platform.OS === 'web') return;

  try {
    await ensureChannel();
    await cancelReminders();

    const channelId = Platform.OS === 'android' ? CHANNEL_ID : undefined;

    if (plan.morning.enabled) {
      const content = morningContent(plan.morning);
      await scheduleNotificationAsync({
        identifier: MORNING_KIND,
        content: {
          ...content,
          sound: 'default',
          data: { kind: MORNING_KIND, screen: 'focus' },
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DAILY,
          hour: plan.morning.hour,
          minute: plan.morning.minute,
          channelId,
        },
      });
    }

    if (plan.evening.enabled) {
      const content = eveningContent(plan.evening);
      if (plan.evening.goalMet) {
        // Schedule starting tomorrow so completing today's goal doesn't silence tomorrow.
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(plan.evening.hour, plan.evening.minute, 0, 0);
        await scheduleNotificationAsync({
          identifier: EVENING_KIND,
          content: {
            title:
              plan.evening.streak > 1
                ? `Keep your ${plan.evening.streak}-day streak.`
                : 'Goal still open.',
            body: `${plan.evening.goalMinutes} min goal today.`,
            sound: 'default',
            data: { kind: EVENING_KIND, screen: 'today' },
          },
          trigger: {
            type: SchedulableTriggerInputTypes.DATE,
            date: tomorrow,
            channelId,
          },
        });
      } else {
        await scheduleNotificationAsync({
          identifier: EVENING_KIND,
          content: {
            ...content,
            sound: 'default',
            data: { kind: EVENING_KIND, screen: 'today' },
          },
          trigger: {
            type: SchedulableTriggerInputTypes.DAILY,
            hour: plan.evening.hour,
            minute: plan.evening.minute,
            channelId,
          },
        });
      }
    }
  } catch {
    // Permission can be missing, or notifications can be unavailable on this device.
  }
}

export async function cancelSessionEndNotification() {
  if (Platform.OS === 'web') return;
  try {
    await cancelScheduledNotificationAsync(SESSION_END_ID);
  } catch {
    // Nothing scheduled.
  }
}

export async function scheduleSessionEndNotification(
  title: string,
  secondsFromNow: number,
) {
  if (Platform.OS === 'web') return;
  if (secondsFromNow < 2) return;
  try {
    await ensureChannel();
    await cancelSessionEndNotification();
    const channelId = Platform.OS === 'android' ? CHANNEL_ID : undefined;
    const fireAt = Date.now() + Math.round(secondsFromNow * 1000);
    await scheduleNotificationAsync({
      identifier: SESSION_END_ID,
      content: {
        title: "Time's up",
        body: `${truncate(title, 52)} — add time or mark done.`,
        sound: 'default',
        data: { kind: SESSION_END_ID, screen: 'focus' },
      },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: fireAt,
        channelId,
      },
    });
  } catch {
    // Permission may not be granted; in-app timer still works.
  }
}
