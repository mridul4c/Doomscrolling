import { Linking } from 'react-native';

/**
 * Opens a link, a mail address or a system screen without ever throwing: a phone with no email
 * app, or a blocked link, must not turn into an unhandled promise rejection. Resolves to whether
 * it opened.
 */
export async function openUrl(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

/** The app's page in Android's system settings (notifications, permissions). */
export async function openAppSettings(): Promise<boolean> {
  try {
    await Linking.openSettings();
    return true;
  } catch {
    return false;
  }
}
