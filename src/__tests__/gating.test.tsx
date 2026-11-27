import { act, renderRouter, screen } from 'expo-router/testing-library';

import { completeOnboarding, initOnboardingState, resetOnboarding } from '@/core/onboarding';
import { createMemoryKv } from '@/core/storage';
import { entitlementSource } from '@/product/entitlement';

jest.mock('@/product/config/fonts', () => ({ fontSources: {} }));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hide: jest.fn(),
  hideAsync: jest.fn(() => Promise.resolve()),
}));

describe('route gating', () => {
  beforeEach(() => {
    initOnboardingState(createMemoryKv());
    resetOnboarding();
    entitlementSource.revoke();
  });

  it('walks new user -> paywall -> app, and back to the paywall when entitlement is lost', async () => {
    await renderRouter('./src/app');

    // New user starts in onboarding.
    expect(await screen.findByText('Your phone is taking more than you think.')).toBeTruthy();

    // Finishing onboarding without an entitlement lands on the paywall.
    await act(() => completeOnboarding());
    expect(await screen.findByTestId('dev-unlock')).toBeTruthy();

    // Entitlement unlocks the app.
    await act(() => entitlementSource.grant());
    expect(await screen.findByTestId('dev-lock')).toBeTruthy();

    // Losing the entitlement always returns to the paywall.
    await act(() => entitlementSource.revoke());
    expect(await screen.findByTestId('dev-unlock')).toBeTruthy();
  });
});
