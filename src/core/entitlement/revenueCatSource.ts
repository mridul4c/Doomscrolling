import { AppState } from 'react-native';

import { createStore } from '../state/store';
import { entitlementFromCustomerInfo, type CustomerInfoLike } from './customerInfo';
import { makeEntitlementState, type EntitlementSource, type EntitlementState } from './types';

/** The slice of the RevenueCat SDK this source uses. `Purchases` satisfies it. */
export type EntitlementSdk = {
  getCustomerInfo: () => Promise<CustomerInfoLike>;
  invalidateCustomerInfoCache: () => Promise<void>;
  addCustomerInfoUpdateListener: (listener: (info: CustomerInfoLike) => void) => void;
  removeCustomerInfoUpdateListener: (listener: (info: CustomerInfoLike) => void) => boolean;
};

export const VERIFY_TIMEOUT_MS = 12_000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * Entitlement state from RevenueCat. RevenueCat caches customer info on the device, so a returning
 * subscriber keeps access offline. With no cache and no connection the state is `unverified`
 * (never `none`), so a paying user is not shown the paywall just because they are offline.
 */
export function createRevenueCatEntitlementSource(options: {
  sdk: EntitlementSdk;
  entitlementId: string;
  now?: () => number;
  timeoutMs?: number;
}): EntitlementSource {
  const { sdk, entitlementId, now = Date.now, timeoutMs = VERIFY_TIMEOUT_MS } = options;
  const store = createStore<EntitlementState>(makeEntitlementState('loading'));

  const fromInfo = (info: CustomerInfoLike) =>
    entitlementFromCustomerInfo(info, entitlementId, now());
  const onInfo = (info: CustomerInfoLike) => store.set(fromInfo(info));

  const load = async (force: boolean) => {
    try {
      if (force) await sdk.invalidateCustomerInfoCache().catch(() => {});
      store.set(fromInfo(await withTimeout(sdk.getCustomerInfo(), timeoutMs)));
    } catch {
      // Keep whatever we last knew. Only a state that was never resolved becomes `unverified`.
      store.set((prev) => (prev.status === 'loading' ? makeEntitlementState('unverified') : prev));
    }
  };

  return {
    get: store.get,
    subscribe: (listener) => {
      const unsubscribeStore = store.subscribe(() => listener(store.get()));
      sdk.addCustomerInfoUpdateListener(onInfo);
      // Re-check when the app returns to the foreground (renewals, refunds, fixed payment methods).
      const appState = AppState.addEventListener('change', (next) => {
        if (next === 'active') void load(false);
      });
      return () => {
        unsubscribeStore();
        sdk.removeCustomerInfoUpdateListener(onInfo);
        appState.remove();
      };
    },
    refresh: () => load(false),
    retry: async () => {
      store.set((prev) => (prev.status === 'unverified' ? makeEntitlementState('loading') : prev));
      await load(true);
    },
    apply: (state) => store.set(state),
  };
}
