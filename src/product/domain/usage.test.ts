import { addDays } from '@/core/time';

import {
  appUsageTotals,
  baselineFromDays,
  dayBoundaries,
  localMidnightMs,
  packagesForApps,
  usageRowsFromDays,
  type UsageDay,
} from './usage';
import type { UsageRow } from './progress';

const HOUR = 3_600_000;
const day = (date: string, hours: number, per: Record<string, number> = {}): UsageDay => ({
  date,
  totalMs: hours * HOUR,
  perPackageMs: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v * HOUR])),
});

describe('day boundaries', () => {
  it('are local midnights, plus the start of the day after the last', () => {
    const boundaries = dayBoundaries(['2026-11-27', '2026-11-28']);
    expect(boundaries).toEqual([
      new Date(2026, 10, 27).getTime(),
      new Date(2026, 10, 28).getTime(),
      new Date(2026, 10, 29).getTime(),
    ]);
  });

  it('one date gives two boundaries; none gives none', () => {
    expect(dayBoundaries(['2026-11-27'])).toHaveLength(2);
    expect(dayBoundaries([])).toEqual([]);
  });

  it('rolls over month and year ends', () => {
    const b = dayBoundaries(['2026-12-31']);
    expect(b[1]).toBe(new Date(2027, 0, 1).getTime());
  });

  it('localMidnightMs is midnight in the device zone', () => {
    const d = new Date(localMidnightMs('2026-11-27'));
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([
      2026, 10, 27, 0, 0,
    ]);
  });
});

describe('packagesForApps', () => {
  it('maps the picked apps to Android packages, without duplicates', () => {
    expect(packagesForApps(['instagram', 'youtube', 'instagram'])).toEqual([
      'com.instagram.android',
      'com.google.android.youtube',
    ]);
  });

  it('knows both TikTok packages', () => {
    expect(packagesForApps(['tiktok_reels'])).toEqual([
      'com.zhiliaoapp.musically',
      'com.ss.android.ugc.trill',
    ]);
  });

  it('skips apps that have no fixed package (games, something else)', () => {
    expect(packagesForApps(['games', 'other'])).toEqual([]);
    expect(packagesForApps([])).toEqual([]);
  });
});

describe('usageRowsFromDays', () => {
  it('writes the day total and one row per used app, all marked tracked', () => {
    const rows = usageRowsFromDays([day('2026-11-27', 4, { 'com.instagram.android': 1.5 })]);
    expect(rows).toEqual([
      { localDate: '2026-11-27', packageName: '', ms: 4 * HOUR, source: 'tracked' },
      {
        localDate: '2026-11-27',
        packageName: 'com.instagram.android',
        ms: 1.5 * HOUR,
        source: 'tracked',
      },
    ]);
  });

  it('skips days with no usage, so an empty reading never overrides a manual check-in', () => {
    expect(
      usageRowsFromDays([day('2026-11-27', 0), day('2026-11-28', 2)]).map((r) => r.localDate),
    ).toEqual(['2026-11-28']);
  });

  it('skips apps with no time', () => {
    expect(
      usageRowsFromDays([day('2026-11-27', 2, { a: 0, b: 1 })]).map((r) => r.packageName),
    ).toEqual(['', 'b']);
  });
});

describe('baselineFromDays ("Check my real number")', () => {
  const week = (hours: number[]) => hours.map((h, i) => day(addDays('2026-11-20', i), h));

  it('averages the days the phone was used, to the nearest half hour', () => {
    expect(baselineFromDays(week([5, 6, 7, 6, 5, 6, 7]))).toBe(6);
    expect(baselineFromDays(week([4, 5]))).toBe(4.5);
    expect(baselineFromDays(week([5.1, 5.2, 5.0]))).toBe(5);
  });

  it('ignores days with almost no use (a lost phone, a new install)', () => {
    expect(baselineFromDays(week([6, 6, 0, 0.05, 6]))).toBe(6);
  });

  it('needs at least two real days of history', () => {
    expect(baselineFromDays(week([6]))).toBeNull();
    expect(baselineFromDays(week([6, 0, 0]))).toBeNull();
    expect(baselineFromDays([])).toBeNull();
  });
});

describe('appUsageTotals', () => {
  const row = (
    localDate: string,
    packageName: string,
    hours: number,
    source: UsageRow['source'] = 'tracked',
  ): UsageRow => ({
    localDate,
    packageName,
    ms: hours * HOUR,
    source,
  });
  const dates = ['2026-11-26', '2026-11-27', '2026-11-28'];

  it('adds each picked app over the dates, biggest first, with a daily average', () => {
    const totals = appUsageTotals(
      [
        row('2026-11-26', 'com.instagram.android', 1),
        row('2026-11-27', 'com.instagram.android', 2),
        row('2026-11-27', 'com.google.android.youtube', 4.5),
      ],
      ['instagram', 'youtube'],
      dates,
    );
    expect(totals.map((t) => t.app)).toEqual(['youtube', 'instagram']);
    expect(totals[1]).toMatchObject({ app: 'instagram', hours: 3 });
    expect(totals[1].averageHours).toBeCloseTo(1);
  });

  it('adds both TikTok packages together', () => {
    const totals = appUsageTotals(
      [
        row('2026-11-27', 'com.zhiliaoapp.musically', 1),
        row('2026-11-27', 'com.ss.android.ugc.trill', 0.5),
      ],
      ['tiktok_reels'],
      dates,
    );
    expect(totals[0].hours).toBeCloseTo(1.5);
  });

  it('only counts apps the user picked, days in range, and tracked rows', () => {
    const totals = appUsageTotals(
      [
        row('2026-11-27', 'com.reddit.frontpage', 3), // not picked
        row('2026-11-01', 'com.instagram.android', 5), // out of range
        row('2026-11-27', 'com.instagram.android', 2, 'manual'), // not tracked
      ],
      ['instagram'],
      dates,
    );
    expect(totals).toEqual([]);
  });

  it('has nothing for apps without a package', () => {
    expect(appUsageTotals([row('2026-11-27', 'x', 1)], ['games', 'other'], dates)).toEqual([]);
  });
});
