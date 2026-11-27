import { entitlementFromCustomerInfo, type CustomerInfoLike } from '../entitlement/customerInfo';
import { classifyPurchaseError } from './errors';
import { toPaywallOffering, type RcOfferingLike, type RcPackageLike } from './mapOffering';
import type { OfferingsResult, PurchaseOutcome, PurchasesClient, RestoreOutcome } from './types';

/** The slice of the RevenueCat SDK the paywall uses. `Purchases` satisfies it. */
export type PaywallSdk = {
  getOfferings: () => Promise<{
    current: RcOfferingLike | null;
    all: Record<string, RcOfferingLike>;
  }>;
  purchasePackage: (pkg: RcPackageLike) => Promise<{ customerInfo: CustomerInfoLike }>;
  restorePurchases: () => Promise<CustomerInfoLike>;
};

export function createRevenueCatClient(options: {
  sdk: PaywallSdk;
  entitlementId: string;
  now?: () => number;
}): PurchasesClient {
  const { sdk, entitlementId, now = Date.now } = options;
  // Purchases need the SDK's own package object, so keep them from the last offerings fetch.
  const packages = new Map<string, RcPackageLike>();
  const keyOf = (offeringId: string, planId: string) => `${offeringId}::${planId}`;

  const getOfferings = async (): Promise<OfferingsResult> => {
    const offerings = await sdk.getOfferings();
    packages.clear();
    const byId: OfferingsResult['byId'] = {};
    for (const [id, offering] of Object.entries(offerings.all)) {
      byId[id] = toPaywallOffering(offering);
      for (const pkg of offering.availablePackages) packages.set(keyOf(id, pkg.identifier), pkg);
    }
    const current = offerings.current ? (byId[offerings.current.identifier] ?? null) : null;
    return { current, byId };
  };

  return {
    getOfferings,

    purchase: async (offeringId, planId): Promise<PurchaseOutcome> => {
      try {
        let pkg = packages.get(keyOf(offeringId, planId));
        if (!pkg) {
          await getOfferings();
          pkg = packages.get(keyOf(offeringId, planId));
        }
        if (!pkg) return { kind: 'failed', reason: 'unavailable', retryable: false };

        const { customerInfo } = await sdk.purchasePackage(pkg);
        const entitlement = entitlementFromCustomerInfo(customerInfo, entitlementId, now());
        // The store took the payment but the entitlement did not unlock: a configuration problem
        // (wrong entitlement id, product not attached). Say so instead of hanging on the paywall.
        if (!entitlement.isEntitled) {
          return { kind: 'failed', reason: 'entitlement_missing', retryable: false };
        }
        return { kind: 'success', entitlement };
      } catch (error) {
        return classifyPurchaseError(error);
      }
    },

    restore: async (): Promise<RestoreOutcome> => {
      try {
        const info = await sdk.restorePurchases();
        const entitlement = entitlementFromCustomerInfo(info, entitlementId, now());
        return entitlement.isEntitled ? { kind: 'restored', entitlement } : { kind: 'nothing' };
      } catch (error) {
        const classified = classifyPurchaseError(error);
        return {
          kind: 'failed',
          reason: classified.kind === 'failed' ? classified.reason : 'unknown',
        };
      }
    },
  };
}
