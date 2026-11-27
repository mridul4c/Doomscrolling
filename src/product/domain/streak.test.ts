import { computeStreaks } from './streak';

describe('computeStreaks', () => {
  it('is zero with no completions', () => {
    expect(computeStreaks([], '2026-11-27')).toEqual({
      current: 0,
      longest: 0,
      completedToday: false,
    });
  });

  it('counts consecutive days ending today', () => {
    expect(computeStreaks(['2026-11-25', '2026-11-26', '2026-11-27'], '2026-11-27')).toEqual({
      current: 3,
      longest: 3,
      completedToday: true,
    });
  });

  it('keeps the streak alive through today while today is still open', () => {
    expect(computeStreaks(['2026-11-25', '2026-11-26'], '2026-11-27')).toEqual({
      current: 2,
      longest: 2,
      completedToday: false,
    });
  });

  it('breaks the streak once a whole day has been missed, keeping the longest', () => {
    expect(
      computeStreaks(['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-25'], '2026-11-27'),
    ).toEqual({ current: 0, longest: 3, completedToday: false });
    expect(
      computeStreaks(['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-26'], '2026-11-27'),
    ).toMatchObject({ current: 1, longest: 3 });
  });

  it('finds the longest run anywhere, not just the latest', () => {
    const dates = [
      '2026-11-01',
      '2026-11-02',
      '2026-11-03',
      '2026-11-04',
      '2026-11-10',
      '2026-11-11',
    ];
    expect(computeStreaks(dates, '2026-11-11')).toMatchObject({ current: 2, longest: 4 });
  });

  it('ignores duplicates and order', () => {
    expect(
      computeStreaks(['2026-11-27', '2026-11-26', '2026-11-27', '2026-11-25'], '2026-11-27'),
    ).toMatchObject({ current: 3, longest: 3 });
  });

  it('counts across month and year boundaries', () => {
    expect(computeStreaks(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01')).toMatchObject({
      current: 3,
      longest: 3,
    });
  });
});
