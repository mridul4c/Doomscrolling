import { createStore, type Store } from '@/core/state/store';
import type { KeyValueStore } from '@/core/storage';

import type { UsageClient } from './client';

export type AccessSource = 'onboarding' | 'settings';

export type UsageAccessState = {
  status: 'unsupported' | 'granted' | 'not_granted';
  /** The explanation screen: what we read, why, and how to switch it on. */
  explainer: null | { phase: 'explain' | 'waiting' | 'denied'; source: AccessSource };
  /** The user said "not now" at least once: stop promoting it. */
  declined: boolean;
};

export type UsageAccess = {
  store: Store<UsageAccessState>;
  /** Re-reads the permission. Call when the app returns to the foreground. */
  refresh: () => void;
  /** Shows the explainer; resolves true once access is granted, false if the user declines. */
  request: (source: AccessSource) => Promise<boolean>;
  /** The explainer's "Open settings" (and "Try again") button. */
  openSettings: () => void;
  /** The explainer's "Not now" button. */
  decline: () => void;
  /** "Delete all data": forgets that the user said "not now". */
  reset: () => void;
};

type Track = (
  name: 'usage_access_granted' | 'usage_access_denied',
  props: { source: AccessSource },
) => void;

const DECLINED_KEY = 'usage:declined';

/**
 * The permission flow for "Usage access", which Android only lets users grant on a system
 * settings screen: explain, send them there, notice when they come back, and report the outcome.
 */
export function createUsageAccess(deps: {
  client: UsageClient;
  kv: KeyValueStore;
  track: Track;
}): UsageAccess {
  const { client, kv, track } = deps;

  const readStatus = (): UsageAccessState['status'] =>
    !client.isAvailable ? 'unsupported' : client.hasAccess() ? 'granted' : 'not_granted';

  const store = createStore<UsageAccessState>({
    status: readStatus(),
    explainer: null,
    declined: kv.get(DECLINED_KEY) === '1',
  });

  let pending: { promise: Promise<boolean>; resolve: (granted: boolean) => void } | null = null;
  const settle = (granted: boolean) => {
    pending?.resolve(granted);
    pending = null;
  };

  const refresh = () => {
    const before = store.get();
    const status = readStatus();
    const explainer = before.explainer;

    if (status === 'granted') {
      if (explainer) {
        track('usage_access_granted', { source: explainer.source });
        store.set({ ...before, status, explainer: null });
        settle(true);
      } else {
        // Enabled from Android's own settings, outside our flow.
        if (before.status === 'not_granted') {
          track('usage_access_granted', { source: 'settings' });
          store.set({ ...before, status });
        }
      }
      return;
    }

    // Back from settings without turning it on.
    if (status === 'not_granted' && explainer?.phase === 'waiting') {
      track('usage_access_denied', { source: explainer.source });
      store.set({ ...before, status, explainer: { ...explainer, phase: 'denied' } });
      return;
    }
    if (status !== before.status) store.set({ ...before, status });
  };

  return {
    store,
    refresh,

    request: (source) => {
      const { status, explainer } = store.get();
      if (status === 'unsupported') return Promise.resolve(false);
      if (status === 'granted') return Promise.resolve(true);
      if (pending && explainer) return pending.promise;
      let resolve!: (granted: boolean) => void;
      const promise = new Promise<boolean>((r) => (resolve = r));
      pending = { promise, resolve };
      store.set({ ...store.get(), explainer: { phase: 'explain', source } });
      return promise;
    },

    openSettings: () => {
      const state = store.get();
      if (!state.explainer) return;
      client.openAccessSettings();
      store.set({ ...state, explainer: { ...state.explainer, phase: 'waiting' } });
    },

    decline: () => {
      const state = store.get();
      if (state.explainer && state.explainer.phase !== 'denied') {
        track('usage_access_denied', { source: state.explainer.source });
      }
      kv.set(DECLINED_KEY, '1');
      store.set({ ...state, explainer: null, declined: true });
      settle(false);
    },

    reset: () => {
      kv.remove(DECLINED_KEY);
      store.set({ ...store.get(), explainer: null, declined: false });
      settle(false);
    },
  };
}
