export type EntitlementStatus =
  | 'loading' // not known yet: show splash, never the paywall
  | 'unverified' // could not reach the store and nothing is cached: ask the user to reconnect
  | 'active'
  | 'trial'
  | 'grace' // payment problem inside Google Play's grace period (or its renewal gap): still entitled
  | 'billing_issue' // Play account hold: not entitled until the payment method is fixed
  | 'expired'
  | 'none';

export type EntitlementState = {
  status: EntitlementStatus;
  isEntitled: boolean;
  expiresAt: Date | null;
  willRenew: boolean | null;
  /** Where the user manages or fixes their subscription (Google Play), when the store gave one. */
  managementUrl: string | null;
};

const ENTITLED: ReadonlySet<EntitlementStatus> = new Set(['active', 'trial', 'grace']);

export function isEntitledStatus(status: EntitlementStatus): boolean {
  return ENTITLED.has(status);
}

export function makeEntitlementState(
  status: EntitlementStatus,
  extra: Partial<Pick<EntitlementState, 'expiresAt' | 'willRenew' | 'managementUrl'>> = {},
): EntitlementState {
  return {
    status,
    isEntitled: isEntitledStatus(status),
    expiresAt: extra.expiresAt ?? null,
    willRenew: extra.willRenew ?? null,
    managementUrl: extra.managementUrl ?? null,
  };
}

/** Backed by RevenueCat in the app, an in-memory stub in dev builds without a key, or a fake in tests. */
export type EntitlementSource = {
  get: () => EntitlementState;
  subscribe: (listener: (state: EntitlementState) => void) => () => void;
  refresh: () => Promise<void>;
  /** Re-checks with the store, bypassing the cache (the "Retry" button). */
  retry: () => Promise<void>;
  /** Applies a state we already know (right after a purchase or restore). */
  apply: (state: EntitlementState) => void;
};
