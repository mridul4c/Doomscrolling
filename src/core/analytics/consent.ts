import { createStore, useStore, type Store } from '@/core/state/store';
import type { KeyValueStore } from '@/core/storage';

const KEY = 'privacy:analytics';

export type AnalyticsConsent = {
  store: Store<{ enabled: boolean }>;
  /** Applies the saved (or default) choice to the analytics providers. Call once at startup. */
  apply: () => void;
  /** The user's choice: saved, and applied at once. */
  set: (enabled: boolean) => void;
  /** "Delete all data": forgets the choice and goes back to the default. */
  reset: () => void;
};

/**
 * Whether usage and crash data may be collected. Providers start switched off (see
 * `firebase.json`), so nothing is collected until `apply` has run with the user's choice.
 */
export function createAnalyticsConsent(deps: {
  kv: KeyValueStore;
  /** What applies until the user chooses (for example: off in regions that require opt-in). */
  defaultEnabled: () => boolean;
  setCollection: (enabled: boolean) => void;
}): AnalyticsConsent {
  const { kv, defaultEnabled, setCollection } = deps;
  const read = (): boolean => {
    const saved = kv.get(KEY);
    return saved === null ? defaultEnabled() : saved === '1';
  };
  const store = createStore({ enabled: read() });

  const applyCurrent = () => setCollection(store.get().enabled);

  return {
    store,
    apply: applyCurrent,
    set: (enabled) => {
      kv.set(KEY, enabled ? '1' : '0');
      store.set({ enabled });
      applyCurrent();
    },
    reset: () => {
      kv.remove(KEY);
      store.set({ enabled: defaultEnabled() });
      applyCurrent();
    },
  };
}

export function useAnalyticsConsent(consent: AnalyticsConsent): boolean {
  return useStore(consent.store).enabled;
}
