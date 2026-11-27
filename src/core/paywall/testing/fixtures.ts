import { makeEntitlementState } from '../../entitlement/types';
import type { OfferingsResult, PaywallOffering, Plan, PurchasesClient } from '../types';

export const weeklyPlan = (overrides: Partial<Plan> = {}): Plan => ({
  id: '$rc_weekly',
  type: 'weekly',
  productId: 'weekly_product',
  price: 4.99,
  currencyCode: 'USD',
  priceString: '$4.99',
  pricePerWeekString: '$4.99',
  trialDays: 3,
  ...overrides,
});

export const annualPlan = (overrides: Partial<Plan> = {}): Plan => ({
  id: '$rc_annual',
  type: 'annual',
  productId: 'annual_product',
  price: 39.99,
  currencyCode: 'USD',
  priceString: '$39.99',
  pricePerWeekString: '$0.77',
  trialDays: null,
  ...overrides,
});

export const offering = (overrides: Partial<PaywallOffering> = {}): PaywallOffering => ({
  id: 'default',
  metadata: {},
  plans: [weeklyPlan(), annualPlan()],
  ...overrides,
});

export const exitOffering = (): PaywallOffering => ({
  id: 'exit_offer',
  metadata: {},
  plans: [
    annualPlan({
      productId: 'annual_exit_product',
      price: 19.99,
      priceString: '$19.99',
      pricePerWeekString: '$0.38',
    }),
  ],
});

export function offerings(main: PaywallOffering = offering()): OfferingsResult {
  const exit = exitOffering();
  return { current: main, byId: { [main.id]: main, [exit.id]: exit } };
}

/**
 * A fully mocked store. Override individual methods per test with `jest.fn(...)` (any arity).
 */
export function fakeClient(overrides: Partial<PurchasesClient> = {}): jest.Mocked<PurchasesClient> {
  return {
    getOfferings: jest.fn(async () => offerings()),
    purchase: jest.fn(async () => ({
      kind: 'success' as const,
      entitlement: makeEntitlementState('trial'),
    })),
    restore: jest.fn(async () => ({ kind: 'nothing' as const })),
    ...overrides,
  } as jest.Mocked<PurchasesClient>;
}
