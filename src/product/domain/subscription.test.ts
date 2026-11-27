import { makeEntitlementState } from '@/core/entitlement';

import { describeSubscription } from './subscription';

const date = new Date(2026, 11, 20, 12, 0);
const fmt = () => '20 Dec 2026';

describe('describeSubscription', () => {
  it('describes a free trial and when it ends', () => {
    expect(
      describeSubscription(
        makeEntitlementState('trial', { expiresAt: date, willRenew: true }),
        fmt,
      ),
    ).toBe('Free trial · ends 20 Dec 2026');
  });

  it('says so when the trial was cancelled', () => {
    expect(
      describeSubscription(
        makeEntitlementState('trial', { expiresAt: date, willRenew: false }),
        fmt,
      ),
    ).toBe('Free trial · cancelled, access until 20 Dec 2026');
  });

  it('describes an active plan and its renewal, or the end of a cancelled one', () => {
    expect(
      describeSubscription(
        makeEntitlementState('active', { expiresAt: date, willRenew: true }),
        fmt,
      ),
    ).toBe('Active · renews 20 Dec 2026');
    expect(
      describeSubscription(
        makeEntitlementState('active', { expiresAt: date, willRenew: false }),
        fmt,
      ),
    ).toBe('Active · cancelled, access until 20 Dec 2026');
  });

  it('copes with a missing date', () => {
    expect(describeSubscription(makeEntitlementState('active'))).toBe('Active');
    expect(describeSubscription(makeEntitlementState('trial'))).toBe('Active');
  });

  it('points to Google Play for a payment problem', () => {
    expect(describeSubscription(makeEntitlementState('grace', { expiresAt: date }))).toMatch(
      /payment/i,
    );
  });

  it('says there is no subscription otherwise', () => {
    for (const status of ['none', 'expired', 'billing_issue', 'loading', 'unverified'] as const) {
      expect(describeSubscription(makeEntitlementState(status))).toBe('No active subscription');
    }
  });

  it('formats dates for the current locale by default', () => {
    expect(
      describeSubscription(makeEntitlementState('active', { expiresAt: date, willRenew: true })),
    ).toMatch(/2026/);
  });
});
