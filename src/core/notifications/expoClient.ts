import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  SchedulableTriggerInputTypes,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

import type { ChannelSpec, NotificationsClient, PermissionState } from './types';

const SIGNATURE_KEY = 'sig';

function toPermission(response: {
  granted?: boolean;
  status?: string;
  canAskAgain?: boolean;
}): PermissionState {
  return {
    status: response.granted ? 'granted' : response.status === 'denied' ? 'denied' : 'undetermined',
    canAskAgain: response.canAskAgain ?? true,
  };
}

async function ensureChannels(channels: readonly ChannelSpec[]): Promise<void> {
  if (Platform.OS !== 'android') return;
  for (const channel of channels) {
    await setNotificationChannelAsync(channel.id, {
      name: channel.name,
      description: channel.description,
      importance: AndroidImportance.DEFAULT,
    });
  }
}

/**
 * Local (on-device) notifications only: no push token, no server. Reminders use inexact delivery,
 * so no exact-alarm permission is needed or requested.
 */
export function createExpoNotificationsClient(
  channelsForPrompt: readonly ChannelSpec[] = [],
): NotificationsClient {
  return {
    getPermission: async () => toPermission(await getPermissionsAsync()),

    requestPermission: async () => {
      await ensureChannels(channelsForPrompt); // Android 13+ shows no prompt until a channel exists
      return toPermission(await requestPermissionsAsync());
    },

    ensureChannels,

    listScheduled: async () =>
      (await getAllScheduledNotificationsAsync()).map((n) => {
        const signature = n.content.data?.[SIGNATURE_KEY];
        return { id: n.identifier, signature: typeof signature === 'string' ? signature : null };
      }),

    schedule: async (reminder, signature) => {
      await scheduleNotificationAsync({
        identifier: reminder.id,
        content: {
          title: reminder.title,
          body: reminder.body,
          sound: false,
          data: { ...reminder.data, [SIGNATURE_KEY]: signature },
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DATE,
          date: reminder.at,
          channelId: reminder.channelId,
        },
      });
    },

    cancel: async (ids) => {
      for (const id of ids) await cancelScheduledNotificationAsync(id);
    },
  };
}

/**
 * What to do with a notification that arrives while the app is open. `shouldShow` gets the
 * notification's data; reminders to open the app are pointless when the app is already open.
 */
export function installForegroundPolicy(
  shouldShow: (data: Record<string, unknown>) => boolean,
): void {
  setNotificationHandler({
    handleNotification: async (notification) => {
      const show = shouldShow(notification.request.content.data ?? {});
      return {
        shouldShowBanner: show,
        shouldShowList: show,
        shouldPlaySound: false,
        shouldSetBadge: false,
      };
    },
  });
}
