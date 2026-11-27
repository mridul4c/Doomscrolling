import { dailyHoursByDate, hoursWonBack, minutesSaved, weekBars, type UsageRow } from './progress';

const HOUR = 3_600_000;
const row = (
  localDate: string,
  hours: number,
  source: UsageRow['source'] = 'manual',
  packageName = '',
): UsageRow => ({ localDate, packageName, ms: hours * HOUR, source });

describe('dailyHoursByDate', () => {
  it('reads the daily total from manual check-ins', () => {
    const map = dailyHoursByDate([row('2026-11-26', 4), row('2026-11-27', 3.5)]);
    expect([...map]).toEqual([
      ['2026-11-26', 4],
      ['2026-11-27', 3.5],
    ]);
  });

  it('prefers a tracked total over a manual one for the same day', () => {
    const map = dailyHoursByDate([row('2026-11-27', 5, 'manual'), row('2026-11-27', 3, 'tracked')]);
    expect(map.get('2026-11-27')).toBe(3);
  });

  it('keeps manual days that tracking has no data for', () => {
    const map = dailyHoursByDate([row('2026-11-26', 5, 'manual'), row('2026-11-27', 3, 'tracked')]);
    expect(map.get('2026-11-26')).toBe(5);
  });

  it('ignores per-app rows', () => {
    const map = dailyHoursByDate([row('2026-11-27', 1, 'tracked', 'com.instagram.android')]);
    expect(map.size).toBe(0);
  });
});

describe('hoursWonBack', () => {
  const hours = new Map([
    ['2026-11-25', 4], // 2 h under a 6 h baseline
    ['2026-11-26', 7], // over baseline: counts as 0, never negative
    ['2026-11-27', 5.5], // 0.5 h under
  ]);

  it('adds up what each day with data came in under the baseline', () => {
    expect(hoursWonBack(6, hours, '2026-11-25', '2026-11-27')).toBeCloseTo(2.5);
  });

  it('only counts days inside the range', () => {
    expect(hoursWonBack(6, hours, '2026-11-26', '2026-11-27')).toBeCloseTo(0.5);
  });

  it('counts nothing for days without data', () => {
    expect(hoursWonBack(6, new Map(), '2026-11-01', '2026-11-30')).toBe(0);
  });
});

describe('weekBars', () => {
  it('is the last 7 days ending today, with gaps as null', () => {
    const bars = weekBars(
      '2026-11-27',
      new Map([
        ['2026-11-27', 3],
        ['2026-11-24', 5],
      ]),
    );
    expect(bars.map((b) => b.date)).toEqual([
      '2026-11-21',
      '2026-11-22',
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
    ]);
    expect(bars.map((b) => b.hours)).toEqual([null, null, null, 5, null, null, 3]);
    expect(bars.filter((b) => b.isToday).map((b) => b.date)).toEqual(['2026-11-27']);
  });
});

describe('minutesSaved', () => {
  it('is the baseline minus the day total, never negative, null without data', () => {
    expect(minutesSaved(6, 4.5)).toBe(90);
    expect(minutesSaved(6, 7)).toBe(0);
    expect(minutesSaved(6, null)).toBeNull();
  });
});
