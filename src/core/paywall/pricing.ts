import type { PaywallMetadata, Plan, PlanType } from './types';

/**
 * How much cheaper `annual` is than paying `weekly` for 52 weeks, as a whole percent.
 * Null when it cannot be compared honestly (different currencies) or there is no real saving.
 */
export function savingsPercent(annual: Plan, weekly: Plan): number | null {
  if (annual.currencyCode !== weekly.currencyCode || weekly.price <= 0) return null;
  const fullYear = weekly.price * 52;
  const percent = Math.round((1 - annual.price / fullYear) * 100);
  return percent >= 1 && percent <= 99 ? percent : null;
}

/** Percent a discounted plan saves against the regular price of the same plan type. */
export function discountPercent(discounted: Plan, regular: Plan | undefined): number | null {
  if (!regular || discounted.currencyCode !== regular.currencyCode || regular.price <= 0)
    return null;
  const percent = Math.round((1 - discounted.price / regular.price) * 100);
  return percent >= 1 && percent <= 99 ? percent : null;
}

/** Orders plans by `order`; plan types not listed keep their relative order at the end. */
export function orderPlans(plans: Plan[], order: readonly PlanType[]): Plan[] {
  const rank = (plan: Plan) => {
    const index = order.indexOf(plan.type);
    return index === -1 ? order.length : index;
  };
  return plans
    .map((plan, position) => ({ plan, position }))
    .sort((a, b) => rank(a.plan) - rank(b.plan) || a.position - b.position)
    .map(({ plan }) => plan);
}

/**
 * The preselected plan: the offering's remote `default_plan` (a package id or "weekly"/"annual"),
 * else the configured fallback type, else the first plan.
 */
export function resolveDefaultPlan(
  plans: Plan[],
  metadata: PaywallMetadata,
  fallbackType: PlanType,
): Plan | undefined {
  const wanted = metadata.defaultPlan;
  if (wanted) {
    const match = plans.find((p) => p.id === wanted) ?? plans.find((p) => p.type === wanted);
    if (match) return match;
  }
  return plans.find((p) => p.type === fallbackType) ?? plans[0];
}
