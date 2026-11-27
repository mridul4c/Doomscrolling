import { act, renderRouter, screen } from 'expo-router/testing-library';
import { router } from 'expo-router';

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

  it('opens the milestone share screen from the app, and bounces bad parameters home', async () => {
    await renderRouter('./src/app');
    await act(() => completeOnboarding());
    await act(() => entitlementSource.grant());
    expect(await screen.findByTestId('dev-lock')).toBeTruthy();

    await act(() => router.push('/milestone/7?hours=4.9&streak=7'));
    expect(await screen.findByText('Share your win')).toBeTruthy();
    // The off-screen capture copy of the card is always rendered (and hidden from screen readers).
    expect(screen.getByText('in my first week.', { includeHiddenElements: true })).toBeTruthy();

    await act(() => router.replace('/milestone/9?hours=4.9'));
    expect(await screen.findByTestId('dev-lock')).toBeTruthy();
  });

  it('keeps the milestone screen behind the paywall', async () => {
    await renderRouter('./src/app');
    await act(() => completeOnboarding());
    expect(await screen.findByTestId('dev-unlock')).toBeTruthy();

    await act(() => router.push('/milestone/7?hours=4.9'));
    expect(screen.queryByText('Share your win')).toBeNull();
  });
});
