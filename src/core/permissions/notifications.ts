import {
  AndroidImportance,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

export const DEFAULT_CHANNEL_ID = 'default';

/**
 * Asks for notification permission. On Android 13+ the system prompt only appears once a
 * notification channel exists, so one is created first. Returns whether permission is granted.
 */
export async function requestNotificationPermission(channelName: string): Promise<boolean> {
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
      name: channelName,
      importance: AndroidImportance.DEFAULT,
    });
  }
  const existing = await getPermissionsAsync();
  if (existing.granted) return true;
  const result = await requestPermissionsAsync();
  return result.granted;
}
