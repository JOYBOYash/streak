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

const CHANNEL_ID = 'daily-streak';
const REMINDER_KIND = 'daily-streak-reminder';

export function configureNotificationHandler() {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Daily streak',
    description: 'A quiet reminder to begin.',
    importance: AndroidImportance.DEFAULT,
    sound: null,
    showBadge: false,
    enableVibrate: false,
    lightColor: '#5f7883',
  });
}

export async function ensureNotificationPermission() {
  await ensureChannel();
  const current = await getPermissionsAsync();
  if (current.granted) return true;

  const requested = await requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: false,
      allowSound: false,
    },
  });
  return requested.granted || requested.ios?.status === IosAuthorizationStatus.PROVISIONAL;
}

export async function cancelDailyReminder() {
  try {
    const scheduled = await getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((request) => request.content.data?.kind === REMINDER_KIND)
        .map((request) => cancelScheduledNotificationAsync(request.identifier)),
    );
  } catch {
    // Nothing to cancel.
  }
}

export async function scheduleDailyReminder(hour: number, minute: number) {
  await ensureChannel();
  await cancelDailyReminder();
  await scheduleNotificationAsync({
    content: {
      title: 'Streak',
      body: 'One thing, when you are ready.',
      sound: false,
      data: { kind: REMINDER_KIND },
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
    },
  });
}
