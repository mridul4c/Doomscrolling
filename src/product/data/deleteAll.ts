import type { AppData } from './appData';

/**
 * "Delete all data": everything QuitScroll keeps on the phone, and the analytics identity.
 * Cancels scheduled reminders first, wipes the database and stored keys, then resets every
 * in-memory store so the app returns to the start of onboarding. Never touches the subscription.
 */
export async function deleteAllData(deps: {
  data: AppData;
  resetOnboarding: () => void;
  resetUsage: () => void;
  resetReminders: () => Promise<void>;
  resetAnalyticsConsent: () => void;
  track: (name: 'data_deleted', props: Record<string, never>) => void;
  resetAnalytics: () => void;
}): Promise<void> {
  deps.track('data_deleted', {}); // recorded before the analytics identity is dropped
  await deps.resetReminders();
  deps.data.deleteAll();
  deps.resetOnboarding();
  deps.resetUsage();
  deps.resetAnalyticsConsent();
  deps.resetAnalytics();
}
