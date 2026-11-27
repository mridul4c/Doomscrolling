import { phoneScore } from './score';

describe('phoneScore (target 3.6 h, baseline 6 h)', () => {
  const score = (used: number) => phoneScore(used, 3.6, 6);

  it('is 100 at or under the target', () => {
    expect(score(0)).toBe(100);
    expect(score(3.6)).toBe(100);
  });

  it('is 50 at the baseline', () => {
    expect(score(6)).toBe(50);
  });

  it('falls in a straight line from 100 at target to 50 at baseline', () => {
    expect(score(4.8)).toBe(75); // halfway between 3.6 and 6
    expect(score(3.7)).toBeGreaterThan(95);
  });

  it('falls from 50 at baseline to 0 at 1.5 × baseline', () => {
    expect(score(7.5)).toBe(25); // halfway between 6 and 9
    expect(score(9)).toBe(0);
    expect(score(14)).toBe(0);
  });

  it('never rises as usage grows', () => {
    let previous = 101;
    for (let h = 0; h <= 12; h += 0.25) {
      const s = score(h);
      expect(s).toBeLessThanOrEqual(previous);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s).toBeLessThanOrEqual(100);
      previous = s;
    }
  });

  it('survives a baseline at or below the target', () => {
    expect(phoneScore(5, 5, 5)).toBe(100);
    expect(phoneScore(5.5, 5, 5)).toBeGreaterThanOrEqual(0);
    expect(phoneScore(5.5, 5, 4)).toBeLessThanOrEqual(100);
  });

  it('treats nonsense input as the worst case', () => {
    expect(phoneScore(Number.NaN, 3, 6)).toBe(0);
    expect(phoneScore(-1, 3, 6)).toBe(0);
  });
});
