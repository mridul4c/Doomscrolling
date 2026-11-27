import { createStore } from '../state/store';
import { makeEntitlementState, type EntitlementSource, type EntitlementState } from './types';

/**
 * In-memory stand-in for dev builds that have no RevenueCat key. `grant`/`revoke` exist only in
 * `__DEV__` builds so a release build can never unlock itself.
 */
export function createDevEntitlementSource(): EntitlementSource & {
  grant: () => void;
  revoke: () => void;
} {
  const store = createStore<EntitlementState>(makeEntitlementState('none'));
  return {
    get: store.get,
    subscribe: (listener) => store.subscribe(() => listener(store.get())),
    refresh: async () => {},
    retry: async () => {},
    apply: (state) => {
      if (__DEV__) store.set(state);
    },
    grant: () => {
      if (__DEV__) store.set(makeEntitlementState('active'));
    },
    revoke: () => {
      if (__DEV__) store.set(makeEntitlementState('none'));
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
