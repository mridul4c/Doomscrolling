import { fireEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import { act, renderRouter, screen } from 'expo-router/testing-library';

import { makeEntitlementState } from '@/core/entitlement';
import { completeOnboarding, initOnboardingState, resetOnboarding } from '@/core/onboarding';
import { resetExitOfferSession } from '@/core/paywall';
import { createMemoryKv } from '@/core/storage';
import { hookCopy } from '@/product/config/onboardingCopy';
import { appData } from '@/product/data';
import { purchases } from '@/product/purchases';

jest.mock('@/product/config/fonts', () => ({ fontSources: {} }));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-splash-screen', () => ({
  preventAutoHideAsync: jest.fn(() => Promise.resolve(true)),
  hide: jest.fn(),
  hideAsync: jest.fn(() => Promise.resolve()),
}));

const dev = purchases.devControls!;

describe('route gating', () => {
  beforeEach(() => {
    initOnboardingState(createMemoryKv());
    resetOnboarding();
    resetExitOfferSession();
    appData.markWelcomed();
    dev.revoke();
  });

  it('walks new user -> paywall -> app, and back to the paywall when entitlement is lost', async () => {
    await renderRouter('./src/app');

    // New user starts in onboarding.
    expect(await screen.findByText(hookCopy.title)).toBeTruthy();

    // Finishing onboarding without an entitlement lands on the paywall.
    await act(() => completeOnboarding());
    expect(await screen.findByTestId('paywall-screen')).toBeTruthy();

    // Entitlement unlocks the app.
    await act(() => dev.grant());
    expect(await screen.findByTestId('dev-lock')).toBeTruthy();

    // Losing the entitlement always returns to the paywall.
    await act(() => dev.revoke());
    expect(await screen.findByTestId('paywall-screen')).toBeTruthy();
  });

  it('shows the paywall plans from the store and unlocks through a purchase', async () => {
    await renderRouter('./src/app');
    await act(() => completeOnboarding());
    expect(await screen.findByTestId('plan-$rc_weekly', {}, { timeout: 3000 })).toBeTruthy();

    // What the paywall does after a successful purchase.
    await act(() => purchases.source.apply(makeEntitlementState('trial')));
    expect(await screen.findByTestId('dev-lock')).toBeTruthy();
  });

  it('asks the user to reconnect when the subscription cannot be verified, then recovers', async () => {
    await renderRouter('./src/app');
    await act(() => completeOnboarding());
    expect(await screen.findByTestId('paywall-screen')).toBeTruthy();

    await act(() => purchases.source.apply(makeEntitlementState('unverified')));
    expect(await screen.findByTestId('verify-screen')).toBeTruthy();

    await act(() => purchases.source.apply(makeEntitlementState('active')));
    expect(await screen.findByTestId('dev-lock')).toBeTruthy();
  });

  it('never makes onboarding wait on the store', async () => {
    await act(() => purchases.source.apply(makeEntitlementState('unverified')));
    await renderRouter('./src/app');
    expect(await screen.findByText(hookCopy.title)).toBeTruthy();
  });

  it('opens the terms page from the paywall (it is outside the gate)', async () => {
    await renderRouter('./src/app');
    await act(() => completeOnboarding());
    expect(await screen.findByTestId('paywall-screen')).toBeTruthy();

    await act(() => router.push('/legal/terms'));
    expect(await screen.findByText('Terms of Use')).toBeTruthy();

    await act(() => router.push('/legal/privacy'));
    expect(await screen.findByText('Privacy Policy')).toBeTruthy();
  });

  it('opens the milestone share screen from the app, and bounces bad parameters home', async () => {
    await renderRouter('./src/app');
    await act(() => completeOnboarding());
    await act(() => dev.grant());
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
    expect(await screen.findByTestId('paywall-screen')).toBeTruthy();

    await act(() => router.push('/milestone/7?hours=4.9'));
    expect(screen.queryByText('Share your win')).toBeNull();
  });

  it('welcomes a new subscriber once, then gets out of the way', async () => {
    await act(() => appData.deleteAll());
    await renderRouter('./src/app');
    await act(() => completeOnboarding());
    await act(() => purchases.source.apply(makeEntitlementState('trial')));
    await fireEvent.press(await screen.findByTestId('welcome-cta'));
    expect(screen.queryByTestId('welcome-screen')).toBeNull();
    expect(await screen.findByTestId('today-screen')).toBeTruthy();

    await act(() => dev.revoke());
    await act(() => dev.grant());
    expect(await screen.findByTestId('today-screen')).toBeTruthy();
    expect(screen.queryByTestId('welcome-screen')).toBeNull();
  });
});
