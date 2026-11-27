import { annualPlan, weeklyPlan } from './testing/fixtures';
import { discountPercent, orderPlans, resolveDefaultPlan, savingsPercent } from './pricing';

describe('savingsPercent', () => {
  it('compares a year of weekly payments with the annual price', () => {
    // weekly 4.99 × 52 = 259.48; annual 39.99 → saves 84.6%
    expect(savingsPercent(annualPlan(), weeklyPlan())).toBe(85);
    expect(savingsPercent(annualPlan({ price: 129.74 }), weeklyPlan())).toBe(50);
  });

  it('shows nothing when there is no real saving', () => {
    expect(savingsPercent(annualPlan({ price: 300 }), weeklyPlan())).toBeNull();
    expect(savingsPercent(annualPlan({ price: 259.48 }), weeklyPlan())).toBeNull();
  });

  it('refuses to compare different currencies or a free weekly plan', () => {
    expect(savingsPercent(annualPlan({ currencyCode: 'INR' }), weeklyPlan())).toBeNull();
    expect(savingsPercent(annualPlan(), weeklyPlan({ price: 0 }))).toBeNull();
  });
});

describe('discountPercent', () => {
  it('compares a discounted plan with the regular plan of the same type', () => {
    expect(discountPercent(annualPlan({ price: 19.99 }), annualPlan())).toBe(50);
  });

  it('is null without a comparable regular plan', () => {
    expect(discountPercent(annualPlan({ price: 19.99 }), undefined)).toBeNull();
    expect(discountPercent(annualPlan({ price: 49.99 }), annualPlan())).toBeNull();
    expect(discountPercent(annualPlan({ currencyCode: 'EUR' }), annualPlan())).toBeNull();
  });
});

describe('orderPlans', () => {
  const plans = [annualPlan(), weeklyPlan(), { ...weeklyPlan(), id: 'm', type: 'other' as const }];

  it('orders by the configured plan types, unlisted types last, stable otherwise', () => {
    expect(orderPlans(plans, ['weekly', 'annual']).map((p) => p.type)).toEqual([
      'weekly',
      'annual',
      'other',
    ]);
    expect(orderPlans(plans, ['annual']).map((p) => p.type)).toEqual(['annual', 'weekly', 'other']);
  });

  it('does not mutate its input', () => {
    const copy = [...plans];
    orderPlans(plans, ['weekly']);
    expect(plans).toEqual(copy);
  });
});

describe('resolveDefaultPlan', () => {
  const plans = [weeklyPlan(), annualPlan()];

  it('prefers the offering metadata, by package id or by plan type', () => {
    expect(resolveDefaultPlan(plans, { defaultPlan: '$rc_annual' }, 'weekly')?.id).toBe(
      '$rc_annual',
    );
    expect(resolveDefaultPlan(plans, { defaultPlan: 'annual' }, 'weekly')?.id).toBe('$rc_annual');
  });

  it('falls back to the configured type, then to the first plan', () => {
    expect(resolveDefaultPlan(plans, {}, 'annual')?.id).toBe('$rc_annual');
    expect(resolveDefaultPlan(plans, { defaultPlan: 'lifetime' }, 'weekly')?.id).toBe('$rc_weekly');
    expect(resolveDefaultPlan([annualPlan()], {}, 'weekly')?.id).toBe('$rc_annual');
  });

  it('is undefined for an empty offering', () => {
    expect(resolveDefaultPlan([], {}, 'weekly')).toBeUndefined();
  });
});
