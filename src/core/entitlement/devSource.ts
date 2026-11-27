import { createStore } from '../state/store';
import { makeEntitlementState, type EntitlementSource, type EntitlementState } from './types';

/**
 * In-memory stand-in used until RevenueCat lands in M4. `grant`/`revoke` exist only in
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
    grant: () => {
      if (__DEV__) store.set(makeEntitlementState('active'));
    },
    revoke: () => {
      if (__DEV__) store.set(makeEntitlementState('none'));
    },
  };
}
