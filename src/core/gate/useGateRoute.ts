import { useEntitlement } from '../entitlement/EntitlementProvider';
import { useOnboardingState } from '../onboarding/state';
import { resolveGate, type GateRoute } from './resolveGate';

export function useGateRoute(): GateRoute {
  const entitlement = useEntitlement();
  const onboarding = useOnboardingState();
  return resolveGate({
    storageReady: onboarding.ready,
    entitlementKnown: entitlement.status !== 'loading',
    entitlementVerified: entitlement.status !== 'unverified',
    onboardingDone: onboarding.done,
    isEntitled: entitlement.isEntitled,
  });
}
