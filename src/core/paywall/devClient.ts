import { makeEntitlementState } from '../entitlement/types';
import type { PaywallOffering, PurchasesClient } from './types';

/**
 * Fake store for dev builds with no RevenueCat key. The prices are test data and never reach a
 * release build (the product wires this in only under `__DEV__` and in the QA build).
 */
export function createDevPurchasesClient(
  options: { delayMs?: number; exitOfferingId?: string } = {},
): PurchasesClient {
  const { delayMs = 400, exitOfferingId = 'exit_offer' } = options;
  const wait = () => new Promise<void>((resolve) => setTimeout(resolve, delayMs));

  const main: PaywallOffering = {
    id: 'dev_default',
    metadata: {},
    plans: [
      {
        id: '$rc_weekly',
        type: 'weekly',
        productId: 'dev_weekly',
        price: 4.99,
        currencyCode: 'USD',
        priceString: '$4.99',
        pricePerWeekString: '$4.99',
        trialDays: 3,
      },
      {
        id: '$rc_annual',
        type: 'annual',
        productId: 'dev_annual',
        price: 39.99,
        currencyCode: 'USD',
        priceString: '$39.99',
        pricePerWeekString: '$0.77',
        trialDays: null,
      },
    ],
  };
  const exit: PaywallOffering = {
    id: exitOfferingId,
    metadata: {},
    plans: [
      {
        id: '$rc_annual',
        type: 'annual',
        productId: 'dev_annual_exit',
        price: 19.99,
        currencyCode: 'USD',
        priceString: '$19.99',
        pricePerWeekString: '$0.38',
        trialDays: null,
      },
    ],
  };

  return {
    getOfferings: async () => {
      await wait();
      return { current: main, byId: { [main.id]: main, [exit.id]: exit } };
    },
    purchase: async (offeringId, planId) => {
      await wait();
      const plan = [main, exit]
        .find((o) => o.id === offeringId)
        ?.plans.find((p) => p.id === planId);
      if (!plan) return { kind: 'failed', reason: 'unavailable', retryable: false };
      return {
        kind: 'success',
        entitlement: makeEntitlementState(plan.trialDays ? 'trial' : 'active', {
          willRenew: true,
          expiresAt: new Date(Date.now() + (plan.trialDays ?? 365) * 24 * 60 * 60 * 1000),
        }),
      };
    },
    restore: async () => {
      await wait();
      return { kind: 'nothing' };
    },
  };
}
