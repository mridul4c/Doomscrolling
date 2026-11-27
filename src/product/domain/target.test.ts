import { computeTargets, targetCurve } from './target';

describe('computeTargets', () => {
  it('cuts the baseline by the commitment level', () => {
    const t = computeTargets(6, 'serious');
    expect(t.reduction).toBe(0.4);
    expect(t.dayThirtyHours).toBeCloseTo(3.6);
    expect(t.hoursWonPerWeek).toBeCloseTo(16.8);
  });

  it('wins back more with higher commitment', () => {
    const casual = computeTargets(6, 'casual').hoursWonPerWeek;
    const serious = computeTargets(6, 'serious').hoursWonPerWeek;
    const allIn = computeTargets(6, 'all_in').hoursWonPerWeek;
    expect(casual).toBeLessThan(serious);
    expect(serious).toBeLessThan(allIn);
  });

  it('never goes negative', () => {
    expect(computeTargets(-2, 'casual').hoursWonPerWeek).toBe(0);
  });
});

describe('targetCurve', () => {
  it('glides from the baseline to the day-30 target over 31 points', () => {
    const curve = targetCurve(6, 3.6);
    expect(curve).toHaveLength(31);
    expect(curve[0]).toBe(6);
    expect(curve[30]).toBeCloseTo(3.6);
    expect(curve[15]).toBeCloseTo(4.8);
    expect([...curve].sort((a, b) => b - a)).toEqual(curve);
  });
});
