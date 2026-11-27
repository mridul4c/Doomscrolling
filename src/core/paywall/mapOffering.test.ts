import {
  planTypeOf,
  toPaywallOffering,
  toPlan,
  trialDaysOf,
  type RcOfferingLike,
  type RcPackageLike,
} from './mapOffering';

const product = (overrides: Partial<RcPackageLike['product']> = {}): RcPackageLike['product'] => ({
  identifier: 'quitscroll_weekly:weekly-base',
  price: 149,
  priceString: '₹149.00',
  currencyCode: 'INR',
  pricePerWeekString: '₹149.00',
  introPrice: null,
  defaultOption: null,
  ...overrides,
});

const pkg = (
  packageType: string,
  overrides: Partial<RcPackageLike['product']> = {},
): RcPackageLike => ({
  identifier: `$rc_${packageType.toLowerCase()}`,
  packageType,
  product: product(overrides),
});

describe('trialDaysOf', () => {
  it('reads a Google Play free phase from the default option', () => {
    const p = product({
      defaultOption: { freePhase: { billingPeriod: { unit: 'DAY', value: 3 } } },
    });
    expect(trialDaysOf(p)).toBe(3);
  });

  it('converts weeks and months to days', () => {
    expect(
      trialDaysOf(
        product({ defaultOption: { freePhase: { billingPeriod: { unit: 'WEEK', value: 1 } } } }),
      ),
    ).toBe(7);
    expect(
      trialDaysOf(
        product({ defaultOption: { freePhase: { billingPeriod: { unit: 'MONTH', value: 1 } } } }),
      ),
    ).toBe(30);
  });

  it('has no trial when the user is not eligible (no free phase)', () => {
    expect(trialDaysOf(product({ defaultOption: { freePhase: null } }))).toBeNull();
    expect(trialDaysOf(product())).toBeNull();
  });

  it('falls back to a zero-price intro price, never to a paid intro price', () => {
    expect(
      trialDaysOf(product({ introPrice: { price: 0, periodUnit: 'DAY', periodNumberOfUnits: 3 } })),
    ).toBe(3);
    expect(
      trialDaysOf(product({ introPrice: { price: 1, periodUnit: 'DAY', periodNumberOfUnits: 3 } })),
    ).toBeNull();
  });

  it('ignores zero or unknown periods', () => {
    expect(
      trialDaysOf(
        product({ defaultOption: { freePhase: { billingPeriod: { unit: 'DAY', value: 0 } } } }),
      ),
    ).toBeNull();
    expect(
      trialDaysOf(
        product({ defaultOption: { freePhase: { billingPeriod: { unit: 'UNKNOWN', value: 3 } } } }),
      ),
    ).toBeNull();
  });
});

describe('planTypeOf', () => {
  it('maps the standard package types and treats the rest as other', () => {
    expect(planTypeOf('WEEKLY')).toBe('weekly');
    expect(planTypeOf('ANNUAL')).toBe('annual');
    expect(planTypeOf('MONTHLY')).toBe('other');
    expect(planTypeOf('CUSTOM')).toBe('other');
  });
});

describe('toPlan / toPaywallOffering', () => {
  it('carries store-formatted prices through untouched', () => {
    expect(toPlan(pkg('WEEKLY'))).toEqual({
      id: '$rc_weekly',
      type: 'weekly',
      productId: 'quitscroll_weekly:weekly-base',
      price: 149,
      currencyCode: 'INR',
      priceString: '₹149.00',
      pricePerWeekString: '₹149.00',
      trialDays: null,
    });
  });

  it('maps an offering and parses its metadata', () => {
    const offering: RcOfferingLike = {
      identifier: 'default',
      metadata: { default_plan: 'annual', variant: 'b', headline: 'Win back {hours} a week' },
      availablePackages: [pkg('WEEKLY'), pkg('ANNUAL')],
    };
    const mapped = toPaywallOffering(offering);
    expect(mapped.id).toBe('default');
    expect(mapped.plans.map((p) => p.type)).toEqual(['weekly', 'annual']);
    expect(mapped.metadata).toEqual({
      defaultPlan: 'annual',
      variant: 'b',
      headline: 'Win back {hours} a week',
    });
  });
});
