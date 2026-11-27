import type { PlanType } from '@/core/paywall';

/**
 * Store configuration. No prices or product ids live in code: plans, prices and trials come from
 * the RevenueCat offering. Only the *names* of things we agree on in the dashboard are here.
 */
export const purchaseConfig = {
  /** RevenueCat entitlement id that unlocks the app. Must match the dashboard exactly. */
  entitlementId: 'pro',
  /** RevenueCat offering holding the one discounted exit offer. Null turns the exit offer off. */
  exitOfferingId: 'exit_offer' as string | null,
  /** Plan preselected when the offering's `default_plan` metadata does not say otherwise. */
  fallbackPlan: 'weekly' as PlanType,
  planOrder: ['weekly', 'annual'] as readonly PlanType[],
} as const;
