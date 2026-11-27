import { resolveGate, type GateInput } from './resolveGate';

const base: GateInput = {
  storageReady: true,
  entitlementKnown: true,
  entitlementVerified: true,
  onboardingDone: true,
  isEntitled: true,
};

describe('resolveGate', () => {
  it('waits for local state before routing anywhere', () => {
    expect(resolveGate({ ...base, storageReady: false })).toBe('loading');
    expect(resolveGate({ ...base, storageReady: false, onboardingDone: false })).toBe('loading');
  });

  it('never makes onboarding wait on the store', () => {
    for (const entitlement of [
      { entitlementKnown: false },
      { entitlementVerified: false },
      { isEntitled: true },
      { isEntitled: false },
    ]) {
      expect(resolveGate({ ...base, onboardingDone: false, ...entitlement })).toBe('onboarding');
    }
  });

  it('holds on loading after onboarding until the entitlement is known (no paywall flash)', () => {
    expect(resolveGate({ ...base, entitlementKnown: false })).toBe('loading');
    expect(resolveGate({ ...base, entitlementKnown: false, isEntitled: false })).toBe('loading');
  });

  it('asks the user to reconnect when the subscription cannot be verified', () => {
    expect(resolveGate({ ...base, entitlementVerified: false, isEntitled: false })).toBe('verify');
  });

  it('lands finished-but-unentitled users on the paywall', () => {
    expect(resolveGate({ ...base, isEntitled: false })).toBe('paywall');
  });

  it('lets entitled, onboarded users in', () => {
    expect(resolveGate(base)).toBe('app');
  });
});
