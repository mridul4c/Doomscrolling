import { parsePaywallMetadata } from './metadata';
import type { PaywallOffering, Plan, PlanType } from './types';

/** The parts of RevenueCat's offering/package/product we read (structural, so tests need no SDK). */
export type RcPackageLike = {
  identifier: string;
  packageType: string;
  product: {
    identifier: string;
    price: number;
    priceString: string;
    currencyCode: string;
    pricePerWeekString?: string | null;
    introPrice?: { price: number; periodUnit: string; periodNumberOfUnits: number } | null;
    defaultOption?: {
      freePhase?: { billingPeriod: { unit: string; value: number } } | null;
    } | null;
  };
};

export type RcOfferingLike = {
  identifier: string;
  metadata: Record<string, unknown>;
  availablePackages: RcPackageLike[];
};

const UNIT_DAYS: Record<string, number> = { DAY: 1, WEEK: 7, MONTH: 30, YEAR: 365 };

function toDays(unit: string, count: number): number | null {
  const perUnit = UNIT_DAYS[unit.toUpperCase()];
  return perUnit && count > 0 ? Math.round(perUnit * count) : null;
}

/**
 * Free-trial length in days. On Google Play the product's default option is the best offer the
 * user is eligible for, so no free phase means no trial (ineligible, or none configured).
 */
export function trialDaysOf(product: RcPackageLike['product']): number | null {
  const phase = product.defaultOption?.freePhase;
  if (phase) return toDays(phase.billingPeriod.unit, phase.billingPeriod.value);
  const intro = product.introPrice;
  if (intro && intro.price === 0) return toDays(intro.periodUnit, intro.periodNumberOfUnits);
  return null;
}

export function planTypeOf(packageType: string): PlanType {
  if (packageType === 'WEEKLY') return 'weekly';
  if (packageType === 'ANNUAL') return 'annual';
  return 'other';
}

export function toPlan(pkg: RcPackageLike): Plan {
  const { product } = pkg;
  return {
    id: pkg.identifier,
    type: planTypeOf(pkg.packageType),
    productId: product.identifier,
    price: product.price,
    currencyCode: product.currencyCode,
    priceString: product.priceString,
    pricePerWeekString: product.pricePerWeekString ?? null,
    trialDays: trialDaysOf(product),
  };
}

export function toPaywallOffering(offering: RcOfferingLike): PaywallOffering {
  return {
    id: offering.identifier,
    metadata: parsePaywallMetadata(offering.metadata),
    plans: offering.availablePackages.map(toPlan),
  };
}
