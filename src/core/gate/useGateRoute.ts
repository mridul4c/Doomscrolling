import { useEntitlement } from '../entitlement/EntitlementProvider';
import { useOnboardingProgress } from '../onboarding/progress';
import { resolveGate, type GateRoute } from './resolveGate';

export function useGateRoute(): GateRoute {
  const entitlement = useEntitlement();
  const onboarding = useOnboardingProgress();
  return resolveGate({
    storageReady: onboarding.ready,
    entitlementKnown: entitlement.status !== 'loading',
    onboardingDone: onboarding.done,
    isEntitled: entitlement.isEntitled,
  });
}
