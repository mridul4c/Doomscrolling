import type { EntitlementState } from '../entitlement/types';

export type PlanType = 'weekly' | 'annual' | 'other';

/** One purchasable plan, in store-formatted terms. Never hard-coded: all values come from the store. */
export type Plan = {
  /** RevenueCat package identifier, e.g. "$rc_weekly". */
  id: string;
  type: PlanType;
  productId: string;
  price: number;
  currencyCode: string;
  /** Localised price as the store formats it, e.g. "₹149.00". */
  priceString: string;
  pricePerWeekString: string | null;
  /** Free-trial length in days, when the user is eligible for one. */
  trialDays: number | null;
};

/** Optional remote configuration carried in an offering's RevenueCat metadata. */
export type PaywallMetadata = {
  /** Package id (e.g. "$rc_annual") or plan type ("weekly" | "annual") to preselect. */
  defaultPlan?: string;
  /** Name reported in analytics; falls back to the offering id. */
  variant?: string;
  headline?: string;
  benefits?: string[];
  socialProof?: string;
  ctaTrial?: string;
  ctaNoTrial?: string;
};

export type PaywallOffering = {
  id: string;
  metadata: PaywallMetadata;
  plans: Plan[];
};

export type OfferingsResult = {
  current: PaywallOffering | null;
  byId: Record<string, PaywallOffering>;
};

export type FailureReason =
  | 'network'
  | 'store'
  | 'not_allowed'
  | 'unavailable'
  | 'already_owned'
  | 'entitlement_missing'
  | 'unknown';

export type PurchaseOutcome =
  | { kind: 'success'; entitlement: EntitlementState }
  | { kind: 'cancelled' }
  | { kind: 'pending' }
  | { kind: 'failed'; reason: FailureReason; retryable: boolean };

export type RestoreOutcome =
  | { kind: 'restored'; entitlement: EntitlementState }
  | { kind: 'nothing' }
  | { kind: 'failed'; reason: FailureReason };

/** Everything the paywall needs from the store. RevenueCat in the app; a fake in tests and dev. */
export type PurchasesClient = {
  getOfferings: () => Promise<OfferingsResult>;
  purchase: (offeringId: string, planId: string) => Promise<PurchaseOutcome>;
  restore: () => Promise<RestoreOutcome>;
};
