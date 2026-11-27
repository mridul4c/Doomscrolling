import type { CustomerInfoLike } from '../entitlement/customerInfo';
import type { RcOfferingLike, RcPackageLike } from './mapOffering';
import { createRevenueCatClient, type PaywallSdk } from './revenueCatClient';

const NOW = Date.UTC(2026, 10, 27);

const rcPackage = (id: string, type: string, price = 4.99, trial = false): RcPackageLike => ({
  identifier: id,
  packageType: type,
  product: {
    identifier: `${id}_product`,
    price,
    priceString: `$${price}`,
    currencyCode: 'USD',
    pricePerWeekString: `$${price}`,
    defaultOption: trial ? { freePhase: { billingPeriod: { unit: 'DAY', value: 3 } } } : null,
  },
});

const main: RcOfferingLike = {
  identifier: 'default',
  metadata: {},
  availablePackages: [
    rcPackage('$rc_weekly', 'WEEKLY', 4.99, true),
    rcPackage('$rc_annual', 'ANNUAL', 39.99),
  ],
};
const exit: RcOfferingLike = {
  identifier: 'exit_offer',
  metadata: {},
  availablePackages: [rcPackage('$rc_annual', 'ANNUAL', 19.99)],
};

const info = (
  overrides: Partial<CustomerInfoLike['entitlements']['all']['pro']> | null,
): CustomerInfoLike => ({
  managementURL: null,
  entitlements: {
    all:
      overrides === null
        ? {}
        : {
            pro: {
              isActive: true,
              willRenew: true,
              periodType: 'NORMAL',
              expirationDateMillis: NOW + 7 * 864e5,
              billingIssueDetectedAt: null,
              ...overrides,
            },
          },
  },
});

function sdk(overrides: Partial<jest.Mocked<PaywallSdk>> = {}) {
  const mock: jest.Mocked<PaywallSdk> = {
    getOfferings: jest.fn(async () => ({
      current: main,
      all: { default: main, exit_offer: exit },
    })),
    purchasePackage: jest.fn(async (_pkg: RcPackageLike) => ({
      customerInfo: info({ periodType: 'TRIAL' }),
    })),
    restorePurchases: jest.fn(async () => info({})),
    ...overrides,
  };
  return mock;
}

const client = (s: jest.Mocked<PaywallSdk>) =>
  createRevenueCatClient({ sdk: s, entitlementId: 'pro', now: () => NOW });

describe('getOfferings', () => {
  it('maps the current offering and every named offering, including the exit offer', async () => {
    const result = await client(sdk()).getOfferings();
    expect(result.current?.id).toBe('default');
    expect(result.current?.plans.map((p) => [p.id, p.type, p.trialDays])).toEqual([
      ['$rc_weekly', 'weekly', 3],
      ['$rc_annual', 'annual', null],
    ]);
    expect(result.byId.exit_offer.plans[0].priceString).toBe('$19.99');
  });

  it('has no current offering when none is configured', async () => {
    const s = sdk({ getOfferings: jest.fn(async () => ({ current: null, all: {} })) });
    expect((await client(s).getOfferings()).current).toBeNull();
  });
});

describe('purchase', () => {
  it('buys the right package from the right offering and reports a trial', async () => {
    const s = sdk();
    const c = client(s);
    await c.getOfferings();
    const outcome = await c.purchase('default', '$rc_weekly');

    expect(s.purchasePackage).toHaveBeenCalledWith(main.availablePackages[0]);
    expect(outcome).toMatchObject({
      kind: 'success',
      entitlement: { status: 'trial', isEntitled: true },
    });
  });

  it('keeps the same package id in two offerings apart (annual vs the discounted annual)', async () => {
    const s = sdk();
    const c = client(s);
    await c.getOfferings();
    await c.purchase('exit_offer', '$rc_annual');
    expect(s.purchasePackage).toHaveBeenCalledWith(exit.availablePackages[0]);
  });

  it('refetches offerings if the package is not cached, then fails cleanly if it is truly gone', async () => {
    const s = sdk();
    const c = client(s);
    expect(await c.purchase('default', '$rc_weekly')).toMatchObject({ kind: 'success' });
    expect(s.getOfferings).toHaveBeenCalledTimes(1);

    expect(await c.purchase('default', '$rc_missing')).toEqual({
      kind: 'failed',
      reason: 'unavailable',
      retryable: false,
    });
  });

  it('reports a paid purchase that did not unlock the entitlement (misconfiguration)', async () => {
    const s = sdk({
      purchasePackage: jest.fn(async (_pkg: RcPackageLike) => ({ customerInfo: info(null) })),
    });
    const c = client(s);
    await c.getOfferings();
    expect(await c.purchase('default', '$rc_weekly')).toEqual({
      kind: 'failed',
      reason: 'entitlement_missing',
      retryable: false,
    });
  });

  it('classifies cancellation, pending payments and store errors', async () => {
    const run = async (error: unknown) => {
      const s = sdk({ purchasePackage: jest.fn().mockRejectedValue(error) });
      const c = client(s);
      await c.getOfferings();
      return c.purchase('default', '$rc_weekly');
    };
    expect(await run({ code: '1', userCancelled: true })).toEqual({ kind: 'cancelled' });
    expect(await run({ code: '20' })).toEqual({ kind: 'pending' });
    expect(await run({ code: '6' })).toMatchObject({ kind: 'failed', reason: 'already_owned' });
    expect(await run({ code: '10' })).toMatchObject({ kind: 'failed', reason: 'network' });
  });
});

describe('restore', () => {
  it('restores an active subscription', async () => {
    expect(await client(sdk()).restore()).toMatchObject({
      kind: 'restored',
      entitlement: { status: 'active' },
    });
  });

  it('says so when there is nothing to restore (never subscribed, or expired)', async () => {
    const none = sdk({ restorePurchases: jest.fn(async () => info(null)) });
    expect(await client(none).restore()).toEqual({ kind: 'nothing' });
    const expired = sdk({
      restorePurchases: jest.fn(async () =>
        info({ isActive: false, willRenew: false, expirationDateMillis: NOW - 30 * 864e5 }),
      ),
    });
    expect(await client(expired).restore()).toEqual({ kind: 'nothing' });
  });

  it('reports failures instead of throwing', async () => {
    const s = sdk({ restorePurchases: jest.fn().mockRejectedValue({ code: '10' }) });
    expect(await client(s).restore()).toEqual({ kind: 'failed', reason: 'network' });
  });
});
