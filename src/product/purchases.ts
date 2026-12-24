import Purchases, { LOG_LEVEL } from 'react-native-purchases';

import { getRuntimeConfig } from '@/core/config';
import {
  createDevEntitlementSource,
  createRevenueCatEntitlementSource,
  createUnconfiguredEntitlementSource,
  type EntitlementSdk,
  type EntitlementSource,
} from '@/core/entitlement';
import {
  createDevPurchasesClient,
  createRevenueCatClient,
  type PaywallSdk,
  type PurchasesClient,
} from '@/core/paywall';

import { purchaseConfig } from './config/purchases';
import { devToolsEnabled } from './qa';

export type PurchasesStack = {
  source: EntitlementSource;
  client: PurchasesClient;
  /** Only in dev builds without a RevenueCat key: unlock / lock without a store. */
  devControls: { grant: () => void; revoke: () => void } | null;
};

/** A client for release builds with no store key: shows the paywall's error state, never sells. */
const unavailableClient: PurchasesClient = {
  getOfferings: async () => {
    throw new Error('store not configured');
  },
  purchase: async () => ({ kind: 'failed', reason: 'unavailable', retryable: false }),
  restore: async () => ({ kind: 'failed', reason: 'unavailable' }),
};

/**
 * Picks the store backing this build:
 *  - a RevenueCat key (Google Play key, or the Test Store key in development builds) → RevenueCat
 *  - no key in a development build → in-memory fake store, so the UI can be exercised anywhere
 *  - no key in a release build → never unlocks (the user is asked to reconnect)
 */
export function createPurchasesStack(
  apiKey: string | null = getRuntimeConfig().revenueCatApiKey,
  fakeStoreAllowed: boolean = devToolsEnabled,
): PurchasesStack {
  if (apiKey) {
    void Purchases.setLogLevel(__DEV__ ? LOG_LEVEL.DEBUG : LOG_LEVEL.WARN);
    Purchases.configure({ apiKey });
    // The SDK's own types are stricter than the slices we use; the shapes match at runtime.
    const sdk = Purchases as unknown as EntitlementSdk & PaywallSdk;
    return {
      source: createRevenueCatEntitlementSource({
        sdk,
        entitlementId: purchaseConfig.entitlementId,
      }),
      client: createRevenueCatClient({ sdk, entitlementId: purchaseConfig.entitlementId }),
      devControls: null,
    };
  }
  if (fakeStoreAllowed) {
    const dev = createDevEntitlementSource({ enabled: true });
    return {
      source: dev,
      client: createDevPurchasesClient({
        exitOfferingId: purchaseConfig.exitOfferingId ?? undefined,
      }),
      devControls: { grant: dev.grant, revoke: dev.revoke },
    };
  }
  return {
    source: createUnconfiguredEntitlementSource(),
    client: unavailableClient,
    devControls: null,
  };
}

export const purchases = createPurchasesStack();
