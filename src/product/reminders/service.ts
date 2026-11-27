import { createStore, type Store } from '@/core/state/store';
import type { KeyValueStore } from '@/core/storage';
import {
  reconcileReminders,
  type NotificationsClient,
  type PermissionState,
} from '@/core/notifications';
import type { ClockTime } from '@/core/time';

import { ALL_REMINDER_CHANNELS, ownsReminderId, REMINDER_DEFAULTS } from '../config/reminders';
import { planReminders, type ReminderPlanInput, type ReminderPrefs } from '../domain/reminders';
import { clampReminderTime, loadReminderPrefs, saveReminderPrefs } from './prefs';

export type ReminderState = {
  prefs: ReminderPrefs;
  /** null until the system has been asked once. */
  permission: PermissionState | null;
  /** False where there is no notifications support (web). */
  supported: boolean;
  /** The user said "No thanks" to the free-trial reminder offer on Today. */
  trialPromptDismissed: boolean;
};

/** What the planner needs from the rest of the app (`prefs` and `now` come from the service). */
export type ReminderInputs = Omit<ReminderPlanInput, 'now' | 'prefs'>;

export type ReminderService = {
  store: Store<ReminderState>;
  /** Re-reads the system permission (it can change in Android settings). */
  refreshPermission: () => Promise<void>;
  /**
   * Turns the daily reminders on or off. Turning on asks for permission if needed; resolves to
   * whether reminders are now on.
   */
  setEnabled: (enabled: boolean) => Promise<boolean>;
  setTime: (which: 'morning' | 'evening', time: ClockTime) => void;
  /**
   * Asks the system for permission (for the free-trial reminder) without changing the daily
   * reminder choice. 'blocked' means Android will not show the prompt again.
   */
  requestPermission: () => Promise<'granted' | 'denied' | 'blocked'>;
  dismissTrialPrompt: () => void;
  /** Makes the scheduled notifications match the current state. Calls never overlap. */
  sync: (inputs: ReminderInputs) => Promise<void>;
  /** "Delete all data": forgets preferences and cancels everything. */
  reset: () => Promise<void>;
};

type Track = {
  (name: 'reminders_changed', props: { enabled: boolean }): void;
  (name: 'reminder_time_changed', props: { which: 'morning' | 'evening' }): void;
  (
    name: 'notification_permission',
    props: { granted: boolean; source: 'settings' | 'trial' },
  ): void;
};

const TRIAL_PROMPT_KEY = 'reminders:trial-prompt';

export function createReminderService(deps: {
  client: NotificationsClient | null;
  kv: KeyValueStore;
  now?: () => Date;
  track?: Track;
  onError?: (error: unknown, context: string) => void;
}): ReminderService {
  const { client, kv, now = () => new Date(), track, onError } = deps;

  const store = createStore<ReminderState>({
    prefs: loadReminderPrefs(kv),
    permission: null,
    supported: client !== null,
    trialPromptDismissed: kv.get(TRIAL_PROMPT_KEY) === '1',
  });

  // Only a real change updates the store: the sync hook re-runs on every update, so a fresh but
  // identical object here would loop forever.
  const setPermission = (permission: PermissionState) =>
    store.set((state) =>
      state.permission?.status === permission.status &&
      state.permission.canAskAgain === permission.canAskAgain
        ? state
        : { ...state, permission },
    );

  const savePrefs = (prefs: ReminderPrefs) => {
    saveReminderPrefs(kv, prefs);
    store.set((state) => ({ ...state, prefs }));
  };

  const refreshPermission = async () => {
    if (!client) return;
    try {
      setPermission(await client.getPermission());
    } catch (error) {
      onError?.(error, 'reminders.permission');
    }
  };

  const run = async (inputs: ReminderInputs) => {
    if (!client) return;
    try {
      await client.ensureChannels(ALL_REMINDER_CHANNELS);
      const permission = await client.getPermission();
      setPermission(permission);
      const desired =
        permission.status === 'granted'
          ? planReminders({ ...inputs, now: now(), prefs: store.get().prefs })
          : [];
      await reconcileReminders(client, desired, ownsReminderId);
    } catch (error) {
      onError?.(error, 'reminders.sync');
    }
  };

  // Only the latest request matters, so overlapping calls collapse into one more pass.
  let draining: Promise<void> | null = null;
  let latest: ReminderInputs | null = null;
  const sync = (inputs: ReminderInputs): Promise<void> => {
    latest = inputs;
    draining ??= (async () => {
      try {
        while (latest) {
          const next = latest;
          latest = null;
          await run(next);
        }
      } finally {
        draining = null;
      }
    })();
    return draining;
  };

  return {
    store,
    refreshPermission,

    setEnabled: async (enabled) => {
      if (!enabled) {
        savePrefs({ ...store.get().prefs, enabled: false });
        track?.('reminders_changed', { enabled: false });
        return false;
      }
      if (!client) return false;
      let permission = await client.getPermission().catch(() => null);
      if (permission && permission.status !== 'granted' && permission.canAskAgain) {
        permission = await client.requestPermission().catch(() => permission);
        track?.('notification_permission', {
          granted: permission?.status === 'granted',
          source: 'settings',
        });
      }
      if (permission) setPermission(permission);
      const granted = permission?.status === 'granted';
      if (granted) {
        savePrefs({ ...store.get().prefs, enabled: true });
        track?.('reminders_changed', { enabled: true });
      }
      return granted;
    },

    setTime: (which, time) => {
      const prefs = store.get().prefs;
      const next = clampReminderTime(which, time);
      if (next.hour === prefs[which].hour && next.minute === prefs[which].minute) return;
      savePrefs({ ...prefs, [which]: next });
      track?.('reminder_time_changed', { which });
    },

    requestPermission: async () => {
      if (!client) return 'denied';
      let permission = await client.getPermission().catch(() => null);
      if (permission?.status === 'granted') return 'granted';
      if (permission && !permission.canAskAgain) {
        setPermission(permission);
        return 'blocked';
      }
      permission = await client.requestPermission().catch(() => permission);
      if (permission) setPermission(permission);
      const granted = permission?.status === 'granted';
      track?.('notification_permission', { granted, source: 'trial' });
      if (granted) return 'granted';
      return permission && !permission.canAskAgain ? 'blocked' : 'denied';
    },

    dismissTrialPrompt: () => {
      kv.set(TRIAL_PROMPT_KEY, '1');
      store.set((state) => ({ ...state, trialPromptDismissed: true }));
    },

    sync,

    reset: async () => {
      kv.remove('reminders:prefs');
      kv.remove(TRIAL_PROMPT_KEY);
      store.set((state) => ({
        ...state,
        prefs: { ...REMINDER_DEFAULTS },
        trialPromptDismissed: false,
      }));
      latest = null;
      if (!client) return;
      try {
        await reconcileReminders(client, [], ownsReminderId);
      } catch (error) {
        onError?.(error, 'reminders.reset');
      }
    },
  };
}
