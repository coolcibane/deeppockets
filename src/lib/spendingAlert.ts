/**
 * Scheduling the one notification (`domain/rules/spendingAlert.ts`) with
 * `expo-notifications` — local only, which SDK 57 supports in Expo Go on
 * Android (push is what it does not).
 *
 * The phone never holds more than one: every re-plan cancels the last one
 * first, by the identifier kept here. Off until the student turns it on,
 * which is when the permission is asked for — never at launch.
 */

import * as Notifications from 'expo-notifications';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import type { PlannedAlert } from '@/domain/rules/spendingAlert';

const ENABLED_KEY = 'deep-pockets.spending-alerts';
const SCHEDULED_KEY = 'deep-pockets.spending-alert-id';
/** Android files every notification under a channel the student can turn off by name. */
const CHANNEL = 'spending-pace';

export function spendingAlertsOn(): boolean {
  try {
    return Storage.getItemSync(ENABLED_KEY) === 'on';
  } catch {
    return false;
  }
}

/** Turns them on, asking for permission if it has not been given. */
export async function turnSpendingAlertsOn(): Promise<'on' | 'denied'> {
  try {
    const current = await Notifications.getPermissionsAsync();
    const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) return 'denied';
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Spending pace',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    Storage.setItemSync(ENABLED_KEY, 'on');
    return 'on';
  } catch {
    return 'denied';
  }
}

export async function turnSpendingAlertsOff(): Promise<void> {
  try {
    Storage.setItemSync(ENABLED_KEY, 'off');
  } catch {
    // Left on, the next re-plan finds nothing worth scheduling or is cancelled below.
  }
  await cancelPlanned();
}

async function cancelPlanned(): Promise<void> {
  try {
    const id = Storage.getItemSync(SCHEDULED_KEY);
    if (id !== null) {
      await Notifications.cancelScheduledNotificationAsync(id);
      Storage.removeItemSync(SCHEDULED_KEY);
    }
  } catch {
    // Already fired or already gone.
  }
}

/**
 * The one scheduled notification, replaced: the last one cancelled, and this
 * one scheduled if alerts are on and there is one to send. Null cancels.
 */
export async function replanSpendingAlert(planned: PlannedAlert | null): Promise<void> {
  await cancelPlanned();
  if (planned === null || !spendingAlertsOn()) return;
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: { title: planned.title, body: planned.body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: planned.at,
        channelId: CHANNEL,
      },
    });
    Storage.setItemSync(SCHEDULED_KEY, id);
  } catch {
    // Not scheduled means not sent. Home still says it.
  }
}
