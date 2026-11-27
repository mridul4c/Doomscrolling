export type GateRoute = 'loading' | 'onboarding' | 'paywall' | 'app';

export type GateInput = {
  /** Local state (onboarding progress) has been read. */
  storageReady: boolean;
  /** Entitlement status is known (`status !== 'loading'`). */
  entitlementKnown: boolean;
  onboardingDone: boolean;
  isEntitled: boolean;
};

/**
 * Single routing rule for the whole app.
 * - Unknown state never routes (the splash stays up; no paywall flash for paying users).
 * - Onboarding always comes first; finishing it with no entitlement lands on the paywall.
 * - Without an entitlement the user is always sent back to the paywall.
 */
export function resolveGate(input: GateInput): GateRoute {
  if (!input.storageReady || !input.entitlementKnown) return 'loading';
  if (!input.onboardingDone) return 'onboarding';
  return input.isEntitled ? 'app' : 'paywall';
}
