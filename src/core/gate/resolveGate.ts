export type GateRoute = 'loading' | 'onboarding' | 'verify' | 'paywall' | 'app';

export type GateInput = {
  /** Local state (onboarding progress) has been read. */
  storageReady: boolean;
  /** Entitlement status is known (`status !== 'loading'`). */
  entitlementKnown: boolean;
  /** False when the store could not be reached and nothing is cached. */
  entitlementVerified: boolean;
  onboardingDone: boolean;
  isEntitled: boolean;
};

/**
 * Single routing rule for the whole app.
 * - Onboarding never waits on the store: it needs no subscription.
 * - After onboarding, unknown state never routes (no paywall flash for paying users).
 * - If the subscription cannot be verified (offline, nothing cached) the user is asked to reconnect.
 * - Without an entitlement the user is always sent back to the paywall.
 */
export function resolveGate(input: GateInput): GateRoute {
  if (!input.storageReady) return 'loading';
  if (!input.onboardingDone) return 'onboarding';
  if (!input.entitlementKnown) return 'loading';
  if (!input.entitlementVerified) return 'verify';
  return input.isEntitled ? 'app' : 'paywall';
}
