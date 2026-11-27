import { parsePaywallMetadata } from './metadata';

describe('parsePaywallMetadata', () => {
  it('reads every supported key', () => {
    expect(
      parsePaywallMetadata({
        default_plan: '$rc_annual',
        variant: 'annual_first',
        headline: 'Win back {hours} a week',
        benefits: ['One task a day', 'Streaks'],
        social_proof: 'Built for people who want their time back.',
        cta_trial: 'Try it free',
        cta_no_trial: 'Subscribe',
      }),
    ).toEqual({
      defaultPlan: '$rc_annual',
      variant: 'annual_first',
      headline: 'Win back {hours} a week',
      benefits: ['One task a day', 'Streaks'],
      socialProof: 'Built for people who want their time back.',
      ctaTrial: 'Try it free',
      ctaNoTrial: 'Subscribe',
    });
  });

  it.each([undefined, null, 'text', 42, []])('returns nothing for %p', (raw) => {
    expect(parsePaywallMetadata(raw)).toEqual({});
  });

  it('drops wrong types, empty strings and overlong text instead of failing', () => {
    expect(
      parsePaywallMetadata({
        headline: 42,
        variant: '   ',
        cta_trial: 'x'.repeat(41),
        benefits: 'not a list',
        social_proof: { a: 1 },
      }),
    ).toEqual({});
  });

  it('keeps at most five benefits and skips bad entries', () => {
    const out = parsePaywallMetadata({ benefits: ['a', 7, 'b', '', 'c', 'd', 'e', 'f', 'g'] });
    expect(out.benefits).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('holds remote copy to the same no-medical-claims rule as bundled copy', () => {
    const out = parsePaywallMetadata({
      headline: 'Cure your phone addiction',
      benefits: ['Clinically proven', 'One task a day'],
      social_proof: 'Great for anxiety',
      cta_trial: 'Start free trial',
    });
    expect(out.headline).toBeUndefined();
    expect(out.socialProof).toBeUndefined();
    expect(out.benefits).toEqual(['One task a day']);
    expect(out.ctaTrial).toBe('Start free trial');
  });
});
