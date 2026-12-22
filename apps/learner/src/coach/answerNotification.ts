// The notification on the phone when the coach's answer has arrived in full
// while the app is in the background (SWR-APP-234, D-179). It says only that
// the coach has answered, because the question and the answer could show on
// a locked screen, and it is made on the phone, so it sends nothing. The app
// asks for leave to notify once, when the learner sends the first coach
// question. A push from the server, for an app that has been closed, needs a
// development build and comes later (ADR-002).
import Storage from 'expo-sqlite/kv-store';
import { AppState, LogBox, Platform } from 'react-native';

// Expo Go warns that it lacks push notifications, which the app does not use.
LogBox.ignoreLogs(['`expo-notifications` functionality is not fully supported in Expo Go']);

/** The notifications module, loaded at its first use, after the warning above is silenced. */
function notifications() {
  /* eslint-disable @typescript-eslint/no-require-imports -- an import would load the module, and its warning, before the warning is silenced */
  return require('expo-notifications') as typeof import('expo-notifications');
  /* eslint-enable @typescript-eslint/no-require-imports */
}

/** The channel of the coach's notifications on Android. */
const channelId = 'coach';
/** Whether the app has asked for leave to notify, so that it asks only once. */
const askedKey = 'coachNotificationsAsked';

/**
 * Asks for leave to notify, the first time that the learner sends a coach
 * question. Android 13 asks only once the app has a notification channel, so
 * the channel comes first.
 */
export async function askToNotify(channelName: string): Promise<void> {
  if (Storage.getItemSync(askedKey) === 'yes') return;
  Storage.setItemSync(askedKey, 'yes');
  try {
    const Notifications = notifications();
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(channelId, {
        name: channelName,
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
    if (!granted && canAskAgain) await Notifications.requestPermissionsAsync();
  } catch {
    // Without leave, the answers come without a notification.
  }
}

/** Notifies at once that the coach has answered, while the app is in the background and may notify. */
export async function notifyAnswered(content: { title: string; body: string }): Promise<void> {
  if (AppState.currentState === 'active') return;
  try {
    const Notifications = notifications();
    const { granted } = await Notifications.getPermissionsAsync();
    if (!granted) return;
    await Notifications.scheduleNotificationAsync({ content, trigger: { channelId } });
  } catch {
    // The answer is in the coach when the learner comes back.
  }
}
