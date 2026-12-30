import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { useEntitlement } from '@/core/entitlement';
import { openAppSettings } from '@/core/linking/openUrl';
import { createStore, useStore } from '@/core/state/store';
import type { ClockTime } from '@/core/time';

import { useAppToday } from '../clock';
import { useAppSnapshot } from '../data/context';
import { buildTodayModel } from '../domain/today';
import type { ReminderService, ReminderState } from './service';

const ReminderContext = createContext<ReminderService | null>(null);

/** Used when no provider is mounted: no notifications support. */
const UNSUPPORTED = createStore<ReminderState>({
  prefs: {
    enabled: false,
    morning: { hour: 8, minute: 0 },
    evening: { hour: 20, minute: 30 },
  },
  permission: null,
  supported: false,
  trialPromptDismissed: false,
});

export function RemindersProvider({
  service,
  children,
}: {
  service: ReminderService;
  children: ReactNode;
}) {
  // Notification permission is switched in Android's settings, so re-check on every return.
  useEffect(() => {
    void service.refreshPermission();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void service.refreshPermission();
    });
    return () => subscription.remove();
  }, [service]);

  return <ReminderContext.Provider value={service}>{children}</ReminderContext.Provider>;
}

export function useReminders() {
  const service = useContext(ReminderContext);
  const state = useStore(service?.store ?? UNSUPPORTED);
  const granted = state.permission?.status === 'granted';
  return {
    state,
    /** What the toggle shows: the user wants them, and the system allows them. */
    on: state.prefs.enabled && granted,
    /** Android will not show the prompt again: only system settings can turn them on. */
    blocked: state.permission?.status === 'denied' && state.permission.canAskAgain === false,
    setEnabled: (enabled: boolean) => service?.setEnabled(enabled) ?? Promise.resolve(false),
    setTime: (which: 'morning' | 'evening', time: ClockTime) => service?.setTime(which, time),
    openSystemSettings: () => void openAppSettings(),
    /** Asks for the system permission; 'blocked' means only Android's settings can allow it now. */
    requestPermission: () => service?.requestPermission() ?? Promise.resolve('denied' as const),
    dismissTrialPrompt: () => service?.dismissTrialPrompt(),
  };
}

/**
 * While the paywall is on screen: schedules the "your plan is ready" reminders for someone who has
 * finished the quiz but not started. The app's own sync removes them the moment they do.
 */
export function useStartReminders(waiting: { since: number; firstTask: string } | null): void {
  const service = useContext(ReminderContext);
  const today = useAppToday();
  const { permission } = useStore(service?.store ?? UNSUPPORTED);
  const permissionStatus = permission?.status;
  const since = waiting?.since ?? null;
  const firstTask = waiting?.firstTask ?? '';

  useEffect(() => {
    if (!service) return;
    void service.sync({
      today,
      plan: null,
      taskDoneToday: false,
      usageKnownToday: false,
      trial: { status: 'none', expiresAt: null, willRenew: null },
      waiting: since === null ? undefined : { since: new Date(since), firstTask },
    });
    // The service reads the permission itself; it is here only to trigger a re-run.
  }, [service, today, since, firstTask, permissionStatus]);
}

/**
 * Keeps the scheduled notifications in step with the plan, today's progress, the preferences and
 * the free trial. Runs on launch and whenever any of those change (or the day rolls over).
 */
export function useReminderSync(): void {
  const service = useContext(ReminderContext);
  const snapshot = useAppSnapshot();
  const today = useAppToday();
  const entitlement = useEntitlement();
  const { prefs, permission } = useStore(service?.store ?? UNSUPPORTED);
  const permissionStatus = permission?.status;

  const expiresAtMs = entitlement.expiresAt?.getTime() ?? null;

  useEffect(() => {
    if (!service) return;
    const model = buildTodayModel(snapshot, today);
    void service.sync({
      today,
      plan: snapshot.plan,
      taskDoneToday: model?.taskDone ?? false,
      usageKnownToday: model?.usedHours != null,
      trial: {
        status: entitlement.status,
        expiresAt: expiresAtMs === null ? null : new Date(expiresAtMs),
        willRenew: entitlement.willRenew,
      },
    });
    // prefs and permission are read by the service itself; they are here only to trigger a re-run.
  }, [
    service,
    snapshot,
    today,
    entitlement.status,
    expiresAtMs,
    entitlement.willRenew,
    prefs,
    permissionStatus,
  ]);
}
