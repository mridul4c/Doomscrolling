import { Platform } from 'react-native';

import { recordError, track } from '@/core/analytics';
import { createExpoNotificationsClient, installForegroundPolicy } from '@/core/notifications';

import { appNow } from '../clock';
import { ALL_REMINDER_CHANNELS, FOREGROUND_KINDS } from '../config/reminders';
import { kv } from '../storage';
import { createReminderService } from './service';

const supported = Platform.OS !== 'web';

if (supported) {
  // A reminder to open the app is pointless while it is open; the trial notice still shows.
  installForegroundPolicy((data) => FOREGROUND_KINDS.includes(String(data.kind)));
}

/** The app's reminders, wired to the system's local notifications. */
export const reminderService = createReminderService({
  client: supported ? createExpoNotificationsClient(ALL_REMINDER_CHANNELS) : null,
  kv,
  now: appNow,
  track,
  onError: (error, context) => recordError(error, context),
});
