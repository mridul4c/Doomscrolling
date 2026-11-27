import { makeEntitlementState, type EntitlementState } from './types';

/** The parts of RevenueCat's `PurchasesEntitlementInfo` we read (structural, so tests need no SDK). */
export type EntitlementInfoLike = {
  isActive: boolean;
  willRenew: boolean;
  periodType: string;
  expirationDateMillis: number | null;
  billingIssueDetectedAt: string | null;
};

export type CustomerInfoLike = {
  entitlements: { all: Record<string, EntitlementInfoLike | undefined> };
  managementURL: string | null;
};

/**
 * Google Play can leave entitlements empty for minutes to hours after a period ends, before it
 * reports grace or an extension (RevenueCat's "renewal gap"). A subscription that expired this
 * recently and is still set to renew keeps access instead of bouncing a paying user to the paywall.
 */
export const RENEWAL_GAP_MS = 6 * 60 * 60 * 1000;

/** Maps RevenueCat customer info to our entitlement state. Pure. */
export function entitlementFromCustomerInfo(
  info: CustomerInfoLike,
  entitlementId: string,
  now: number = Date.now(),
): EntitlementState {
  const entitlement = info.entitlements.all[entitlementId];
  const managementUrl = info.managementURL ?? null;
  if (!entitlement) return makeEntitlementState('none', { managementUrl });

  const expiresAt =
    entitlement.expirationDateMillis !== null ? new Date(entitlement.expirationDateMillis) : null;
  const extra = { expiresAt, willRenew: entitlement.willRenew, managementUrl };
  const billingIssue = entitlement.billingIssueDetectedAt !== null;

  if (entitlement.isActive) {
    if (billingIssue) return makeEntitlementState('grace', extra);
    if (entitlement.periodType === 'TRIAL') return makeEntitlementState('trial', extra);
    return makeEntitlementState('active', extra);
  }

  // Not active. Account hold (payment failed past grace) needs the user to fix their payment method.
  if (billingIssue) return makeEntitlementState('billing_issue', extra);

  const justExpired =
    entitlement.expirationDateMillis !== null &&
    now - entitlement.expirationDateMillis >= 0 &&
    now - entitlement.expirationDateMillis < RENEWAL_GAP_MS;
  if (justExpired && entitlement.willRenew) return makeEntitlementState('grace', extra);

  return makeEntitlementState('expired', extra);
}
