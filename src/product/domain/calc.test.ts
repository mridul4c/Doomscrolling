import { AGE_MIDPOINTS, LIFE_EXPECTANCY, MIN_REMAINING_YEARS } from '../config/calc';
import type { AdultAgeRangeId } from '../config/ids';
import {
  computeReclaimed,
  computeShockResult,
  daysPerYear,
  formatDecimal,
  goalEquivalent,
  remainingYears,
  yearsBucket,
  yearsOnPhone,
} from './calc';

describe('remainingYears', () => {
  it('is life expectancy minus the age-range midpoint', () => {
    expect(remainingYears('25_34')).toBe(LIFE_EXPECTANCY - 29.5);
    expect(remainingYears('18_24')).toBe(59);
    expect(remainingYears('65_plus')).toBe(10);
  });

  it('never drops below the configured minimum', () => {
    jest.isolateModules(() => {
      jest.doMock('../config/calc', () => ({
        ...jest.requireActual('../config/calc'),
        LIFE_EXPECTANCY: 70,
      }));
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { remainingYears: guarded } = require('./calc') as typeof import('./calc');
      expect(guarded('65_plus')).toBe(MIN_REMAINING_YEARS);
    });
    jest.dontMock('../config/calc');
  });

  it('is positive and decreasing across adult age ranges', () => {
    const ranges = Object.keys(AGE_MIDPOINTS) as AdultAgeRangeId[];
    const values = ranges.map(remainingYears);
    expect(values.every((v) => v >= MIN_REMAINING_YEARS)).toBe(true);
    expect([...values].sort((a, b) => b - a)).toEqual(values);
  });
});

describe('yearsOnPhone = daily_hours × remaining_years / 24', () => {
  it.each([
    [6, '25_34', 12.625],
    [4, '18_24', 9.8333],
    [12, '65_plus', 5],
    [1, '55_64', 0.8542],
    [0, '25_34', 0],
  ] as const)('%sh/day at %s → %f years', (hours, range, expected) => {
    expect(yearsOnPhone(hours, range)).toBeCloseTo(expected, 3);
  });

  it('clamps nonsense hours to 0..24', () => {
    expect(yearsOnPhone(-3, '25_34')).toBe(0);
    expect(yearsOnPhone(Number.NaN, '25_34')).toBe(0);
    expect(yearsOnPhone(40, '25_34')).toBeCloseTo(50.5);
  });
});

describe('daysPerYear', () => {
  it('is daily_hours × 365 / 24', () => {
    expect(daysPerYear(6)).toBeCloseTo(91.25);
    expect(daysPerYear(12)).toBeCloseTo(182.5);
  });
});

describe('computeShockResult', () => {
  it('bundles the figures the result screen shows', () => {
    const r = computeShockResult({ dailyHours: 6, ageRange: '25_34' });
    expect(r.remainingYears).toBe(50.5);
    expect(r.yearsOnPhone).toBeCloseTo(12.625);
    expect(r.daysPerYear).toBeCloseTo(91.25);
    expect(r.hoursPerYear).toBe(2190);
  });
});

describe('goalEquivalent', () => {
  it('uses the first time-back choice and its hours-per-unit', () => {
    expect(goalEquivalent(6, ['learning', 'fitness'])).toMatchObject({
      goal: 'learning',
      count: 10,
    });
    expect(goalEquivalent(6, ['learning']).text).toBe('learn the basics of 10 new languages');
    expect(goalEquivalent(6, ['reading']).text).toBe('read 312 books');
  });

  it('falls back to reading when nothing was chosen', () => {
    expect(goalEquivalent(2, []).goal).toBe('reading');
  });

  it('always yields at least one unit, even at the 1 h/day minimum', () => {
    for (const goal of [
      'fitness',
      'learning',
      'family',
      'side_project',
      'sleep',
      'reading',
    ] as const) {
      expect(goalEquivalent(1, [goal]).count).toBeGreaterThanOrEqual(1);
    }
  });

  it('uses singular copy for a count of one', () => {
    expect(goalEquivalent(1, ['learning']).text).toBe('learn the basics of 1 new language');
  });
});

describe('formatting and analytics bucket', () => {
  it('buckets years in 2-year steps', () => {
    expect(yearsBucket(12.625)).toBe(12);
    expect(yearsBucket(13.99)).toBe(12);
    expect(yearsBucket(14)).toBe(14);
    expect(yearsBucket(0.3)).toBe(0);
  });

  it('formats to one decimal without a trailing zero', () => {
    expect(formatDecimal(12.625)).toBe('12.6');
    expect(formatDecimal(12.04)).toBe('12');
    expect(formatDecimal(5)).toBe('5');
    expect(formatDecimal(7.5)).toBe('7.5');
  });
});

describe('computeReclaimed', () => {
  const input = {
    dailyHours: 6,
    goalHours: 3.6,
    ageRange: '25_34' as const,
    timeBack: ['learning' as const],
  };

  it('splits the years on the phone into won back and still spent', () => {
    const r = computeReclaimed(input);
    const total = yearsOnPhone(6, '25_34');
    expect(r.years).toBeCloseTo(total * 0.4);
    expect(r.years + r.yearsStillOnPhone).toBeCloseTo(total);
    expect(r.daysPerYear).toBeCloseTo((2.4 * 365) / 24);
    expect(r.equivalent.text).toBe('learn the basics of 4 new languages');
  });

  it('never claims something the hours do not cover: falls back to books', () => {
    // 1 h/day down to 0.75 h is 91 h a year, short of the 200 h behind one language.
    const r = computeReclaimed({ ...input, dailyHours: 1, goalHours: 0.75 });
    expect(r.equivalent.goal).toBe('reading');
    expect(r.equivalent.text).toBe('read 13 books');
  });

  it('is zero, not negative, when the goal is not lower', () => {
    expect(computeReclaimed({ ...input, goalHours: 8 }).years).toBe(0);
  });
});
