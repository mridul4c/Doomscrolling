import {
  entitlementFromCustomerInfo,
  RENEWAL_GAP_MS,
  type CustomerInfoLike,
  type EntitlementInfoLike,
} from './customerInfo';

const NOW = Date.UTC(2026, 10, 27, 12, 0, 0);
const HOUR = 60 * 60 * 1000;

const entitlement = (overrides: Partial<EntitlementInfoLike> = {}): EntitlementInfoLike => ({
  isActive: true,
  willRenew: true,
  periodType: 'NORMAL',
  expirationDateMillis: NOW + 24 * HOUR,
  billingIssueDetectedAt: null,
  ...overrides,
});

const info = (
  ent: EntitlementInfoLike | undefined,
  managementURL: string | null = 'https://play.google.com/store/account/subscriptions',
): CustomerInfoLike => ({ entitlements: { all: ent ? { pro: ent } : {} }, managementURL });

const map = (ent: EntitlementInfoLike | undefined) =>
  entitlementFromCustomerInfo(info(ent), 'pro', NOW);

describe('entitlementFromCustomerInfo', () => {
  it('is "none" for someone who never subscribed, and keeps the management link', () => {
    const state = map(undefined);
    expect(state).toMatchObject({ status: 'none', isEntitled: false });
    expect(state.managementUrl).toBe('https://play.google.com/store/account/subscriptions');
  });

  it('ignores entitlements with a different id', () => {
    const other = { entitlements: { all: { other: entitlement() } }, managementURL: null };
    expect(entitlementFromCustomerInfo(other, 'pro', NOW).status).toBe('none');
  });

  it('active paid subscription', () => {
    expect(map(entitlement())).toMatchObject({
      status: 'active',
      isEntitled: true,
      willRenew: true,
      expiresAt: new Date(NOW + 24 * HOUR),
    });
  });

  it('free trial', () => {
    expect(map(entitlement({ periodType: 'TRIAL' }))).toMatchObject({
      status: 'trial',
      isEntitled: true,
    });
  });

  it('a payment problem while still active is a grace period (keeps access)', () => {
    expect(
      map(entitlement({ billingIssueDetectedAt: '2026-11-26T00:00:00Z', willRenew: false })),
    ).toMatchObject({ status: 'grace', isEntitled: true });
  });

  it('grace beats trial: the actionable state wins', () => {
    expect(
      map(entitlement({ periodType: 'TRIAL', billingIssueDetectedAt: '2026-11-26T00:00:00Z' }))
        .status,
    ).toBe('grace');
  });

  it('inactive with a billing issue is an account hold (no access until fixed)', () => {
    expect(
      map(
        entitlement({
          isActive: false,
          willRenew: false,
          expirationDateMillis: NOW - 48 * HOUR,
          billingIssueDetectedAt: '2026-11-20T00:00:00Z',
        }),
      ),
    ).toMatchObject({ status: 'billing_issue', isEntitled: false });
  });

  it('expired trial or subscription', () => {
    expect(
      map(
        entitlement({
          isActive: false,
          willRenew: false,
          periodType: 'TRIAL',
          expirationDateMillis: NOW - 2 * 24 * HOUR,
        }),
      ),
    ).toMatchObject({ status: 'expired', isEntitled: false });
  });

  describe('Google Play renewal gap', () => {
    const gap = (agoMs: number, willRenew = true) =>
      map(entitlement({ isActive: false, willRenew, expirationDateMillis: NOW - agoMs }));

    it('keeps access for a just-expired subscription that is still set to renew', () => {
      expect(gap(5 * 60 * 1000)).toMatchObject({ status: 'grace', isEntitled: true });
      expect(gap(RENEWAL_GAP_MS - 1).status).toBe('grace');
    });

    it('stops keeping access after the window', () => {
      expect(gap(RENEWAL_GAP_MS).status).toBe('expired');
      expect(gap(RENEWAL_GAP_MS + HOUR).status).toBe('expired');
    });

    it('does not apply when the user cancelled (will not renew)', () => {
      expect(gap(5 * 60 * 1000, false).status).toBe('expired');
    });

    it('does not apply to expirations in the future of the device clock', () => {
      expect(map(entitlement({ isActive: false, expirationDateMillis: NOW + HOUR })).status).toBe(
        'expired',
      );
    });
  });

  it('handles lifetime-style entitlements with no expiry', () => {
    expect(map(entitlement({ expirationDateMillis: null }))).toMatchObject({
      status: 'active',
      expiresAt: null,
    });
  });
});
