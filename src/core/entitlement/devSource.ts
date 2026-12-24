import { createStore } from '../state/store';
import { makeEntitlementState, type EntitlementSource, type EntitlementState } from './types';

/**
 * In-memory stand-in for builds that have no RevenueCat key. `grant`/`revoke` work only when
 * `enabled` (by default: `__DEV__` builds), so an ordinary release build can never unlock itself.
 * The product also enables it for the separate, never-published QA build.
 */
export function createDevEntitlementSource(
  options: { enabled?: boolean } = {},
): EntitlementSource & {
  grant: () => void;
  revoke: () => void;
} {
  const enabled = options.enabled ?? __DEV__;
  const store = createStore<EntitlementState>(makeEntitlementState('none'));
  return {
    get: store.get,
    subscribe: (listener) => store.subscribe(() => listener(store.get())),
    refresh: async () => {},
    retry: async () => {},
    apply: (state) => {
      if (enabled) store.set(state);
    },
    grant: () => {
      if (enabled) store.set(makeEntitlementState('active'));
    },
    revoke: () => {
      if (enabled) store.set(makeEntitlementState('none'));
    },
  };
}

/** Release builds with no store configured: never unlocks, tells the user to reconnect. */
export function createUnconfiguredEntitlementSource(): EntitlementSource {
  const store = createStore<EntitlementState>(makeEntitlementState('unverified'));
  return {
    get: store.get,
    subscribe: (listener) => store.subscribe(() => listener(store.get())),
    refresh: async () => {},
    retry: async () => {},
    apply: () => {},
  };
}
