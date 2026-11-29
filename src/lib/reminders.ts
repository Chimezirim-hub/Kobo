import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'kobo-reminder';
const CHANNEL = 'reminders';

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
} catch {
  // Some environments (for example Expo Go on Android) only support part of this module.
}

export type ReminderSetting = { on: boolean; hour: number };

export async function loadReminder(): Promise<ReminderSetting> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (typeof p.on === 'boolean' && typeof p.hour === 'number') return p;
    }
  } catch {}
  return { on: false, hour: 20 };
}

async function save(s: ReminderSetting) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}

// Creates the Android channel. Returns false if the phone refuses, which is not fatal:
// without our own channel, Android delivers the reminder through its default channel.
async function ensureChannel(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Daily reminder',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      enableVibrate: true,
      showBadge: false,
    });
    return true;
  } catch {
    return false;
  }
}

// Returns an error message, or null on success.
export async function enableReminder(hour: number): Promise<string | null> {
  try {
    // On Android 13 and newer the channel should exist before the permission prompt.
    const channelOk = await ensureChannel();

    const current = await Notifications.getPermissionsAsync();
    let status = current.status;
    if (status !== 'granted') {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') {
      return 'Notifications are blocked for Kobo. Turn them on in your phone’s settings, then try again.';
    }

    // Kobo only schedules this one reminder, so clearing everything first is safe.
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Kobo',
        body: 'Did you spend anything today? Log it in 10 seconds and keep your streak going. 🔥',
      },
      trigger: channelOk
        ? { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: CHANNEL }
        : { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0 },
    });
    await save({ on: true, hour });
    return null;
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    return `Your phone couldn’t schedule the reminder (${detail.slice(0, 120)}). If you are testing in Expo Go, this works fully in the installable app.`;
  }
}

export async function disableReminder(hour: number): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {}
  await save({ on: false, hour });
}
