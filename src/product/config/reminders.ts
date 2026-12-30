import type { ChannelSpec } from '@/core/notifications';
import type { ClockTime } from '@/core/time';

/** Defaults and limits for the daily reminders. Times are in the user's local time. */
export const REMINDER_DEFAULTS: { enabled: boolean; morning: ClockTime; evening: ClockTime } = {
  enabled: true,
  morning: { hour: 8, minute: 0 },
  evening: { hour: 20, minute: 30 },
};

/** Keeps the two reminders apart and out of the small hours. */
export const REMINDER_RANGES: Record<'morning' | 'evening', { min: ClockTime; max: ClockTime }> = {
  morning: { min: { hour: 5, minute: 0 }, max: { hour: 11, minute: 30 } },
  evening: { min: { hour: 17, minute: 0 }, max: { hour: 22, minute: 30 } },
};

export const REMINDER_STEP_MINUTES = 30;

/** Local notifications cannot compute content when they fire, so we schedule ahead and top up. */
export const REMINDER_HORIZON_DAYS = 7;

/** The trial-end reminder goes out this long before the trial ends. */
export const TRIAL_REMINDER_LEAD_MS = 24 * 60 * 60 * 1000;

/**
 * For someone who finished the quiz, allowed notifications and stopped at the paywall: two quiet
 * reminders that their plan is waiting, then nothing. Days count from finishing the quiz.
 */
export const START_REMINDER_DAYS = [1, 3] as const;
export const START_REMINDER_TIME: ClockTime = { hour: 19, minute: 0 };

/** Never schedule something that is about to be in the past. */
export const MIN_LEAD_MS = 60 * 1000;

/** `daily` keeps the id the onboarding permission step already creates. */
export const REMINDER_CHANNELS = {
  daily: {
    id: 'default',
    name: 'Daily reminders',
    description: 'Your daily task and the evening check-in.',
  },
  subscription: {
    id: 'subscription',
    name: 'Subscription reminders',
    description: 'A heads-up the day before a free trial ends.',
  },
} as const satisfies Record<string, ChannelSpec>;

export const ALL_REMINDER_CHANNELS: readonly ChannelSpec[] = Object.values(REMINDER_CHANNELS);

/** Ids of notifications this app schedules (so nothing else is ever cancelled). */
export const REMINDER_ID_PREFIXES = ['daily:', 'evening:', 'trial-end', 'start:'] as const;

export const ownsReminderId = (id: string): boolean =>
  REMINDER_ID_PREFIXES.some((prefix) => id.startsWith(prefix));

/** Notification kinds that may appear while the app is open (the others would just be noise). */
export const FOREGROUND_KINDS: readonly string[] = ['trial'];
