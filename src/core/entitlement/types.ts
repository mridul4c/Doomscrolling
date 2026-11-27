export type EntitlementStatus =
  | 'loading' // not known yet: show splash, never the paywall
  | 'active'
  | 'trial'
  | 'grace' // payment failed, Google Play grace period: still entitled
  | 'billing_issue' // Play account hold: not entitled
  | 'expired'
  | 'none';

export type EntitlementState = {
  status: EntitlementStatus;
  isEntitled: boolean;
  expiresAt: Date | null;
  willRenew: boolean | null;
};

const ENTITLED: ReadonlySet<EntitlementStatus> = new Set(['active', 'trial', 'grace']);

export function isEntitledStatus(status: EntitlementStatus): boolean {
  return ENTITLED.has(status);
}

export function makeEntitlementState(
  status: EntitlementStatus,
  extra: Partial<Pick<EntitlementState, 'expiresAt' | 'willRenew'>> = {},
): EntitlementState {
  return {
    status,
    isEntitled: isEntitledStatus(status),
    expiresAt: extra.expiresAt ?? null,
    willRenew: extra.willRenew ?? null,
  };
}

/** Implemented by RevenueCat in M4; by an in-memory stub until then. */
export type EntitlementSource = {
  get: () => EntitlementState;
  subscribe: (listener: (state: EntitlementState) => void) => () => void;
  refresh: () => Promise<void>;
};
