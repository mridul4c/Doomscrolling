import { resolveGate, type GateInput } from './resolveGate';

const base: GateInput = {
  storageReady: true,
  entitlementKnown: true,
  onboardingDone: true,
  isEntitled: true,
};

describe('resolveGate', () => {
  it('waits while local state or entitlement is unknown', () => {
    expect(resolveGate({ ...base, storageReady: false })).toBe('loading');
    expect(resolveGate({ ...base, entitlementKnown: false })).toBe('loading');
    expect(resolveGate({ ...base, entitlementKnown: false, isEntitled: false })).toBe('loading');
  });

  it('sends new users to onboarding, entitled or not', () => {
    expect(resolveGate({ ...base, onboardingDone: false, isEntitled: false })).toBe('onboarding');
    expect(resolveGate({ ...base, onboardingDone: false, isEntitled: true })).toBe('onboarding');
  });

  it('lands finished-but-unentitled users on the paywall', () => {
    expect(resolveGate({ ...base, isEntitled: false })).toBe('paywall');
  });

  it('lets entitled, onboarded users in', () => {
    expect(resolveGate(base)).toBe('app');
  });
});
