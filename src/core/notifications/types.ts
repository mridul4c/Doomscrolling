export type PermissionState = {
  status: 'granted' | 'denied' | 'undetermined';
  /** False once Android will no longer show the system prompt: the user must use system settings. */
  canAskAgain: boolean;
};

export type ChannelSpec = { id: string; name: string; description?: string };

/** One local notification to show at a specific time. `id` is stable, so re-scheduling replaces it. */
export type ScheduledReminder = {
  id: string;
  at: Date;
  channelId: string;
  title: string;
  body: string;
  /** Small string/number/boolean values only (they travel with the notification). */
  data?: Record<string, string | number | boolean>;
};

export type ScheduledInfo = { id: string; signature: string | null };

/** What the app needs from the system's notifications. A fake in tests. */
export type NotificationsClient = {
  getPermission: () => Promise<PermissionState>;
  /** Shows the system prompt (after making sure the channels exist, which Android 13+ requires). */
  requestPermission: () => Promise<PermissionState>;
  ensureChannels: (channels: readonly ChannelSpec[]) => Promise<void>;
  listScheduled: () => Promise<ScheduledInfo[]>;
  schedule: (reminder: ScheduledReminder, signature: string) => Promise<void>;
  cancel: (ids: readonly string[]) => Promise<void>;
};
