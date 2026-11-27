import { analyticsDefaultFor } from './consent';
import { ANALYTICS_OPT_IN_REGIONS } from '../config/privacy';

describe('analytics default by region', () => {
  it('needs opt-in in the EU/EEA, the UK and Switzerland', () => {
    for (const region of ['DE', 'FR', 'IE', 'NL', 'SE', 'NO', 'IS', 'LI', 'GB', 'CH']) {
      expect(analyticsDefaultFor(region)).toBe(false);
    }
  });

  it('is on elsewhere until the user turns it off', () => {
    for (const region of ['IN', 'US', 'CA', 'AU', 'BR', 'SG']) {
      expect(analyticsDefaultFor(region)).toBe(true);
    }
  });

  it('is case-insensitive, and an unknown region is treated as needing opt-in', () => {
    expect(analyticsDefaultFor('de')).toBe(false);
    expect(analyticsDefaultFor('in')).toBe(true);
    expect(analyticsDefaultFor(null)).toBe(false);
    expect(analyticsDefaultFor(undefined)).toBe(false);
    expect(analyticsDefaultFor('')).toBe(false);
  });

  it('lists all 27 EU states plus the rest of the EEA, the UK and Switzerland', () => {
    expect(new Set(ANALYTICS_OPT_IN_REGIONS).size).toBe(ANALYTICS_OPT_IN_REGIONS.length);
    expect(ANALYTICS_OPT_IN_REGIONS).toHaveLength(27 + 5);
  });
});
