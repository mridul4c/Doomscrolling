import { addDays, diffDays, msUntilNextLocalMidnight, toLocalDate } from './dates';

/**
 * Runs once per time zone (see scripts/test-tz.mjs). Node only reads TZ when the process starts,
 * so each zone needs its own jest run.
 */
const zone = process.env.TZ ?? '';
const hoursInDay = (y: number, m: number, d: number) =>
  (new Date(y, m, d + 1).getTime() - new Date(y, m, d).getTime()) / 3_600_000;

describe(`in ${zone || '(no TZ set)'}`, () => {
  it('is really running in the requested time zone', () => {
    // January offsets in minutes (positive = behind UTC). ICU may rename zones, so check the offset.
    const january: Record<string, number> = {
      'America/New_York': 300,
      'Australia/Sydney': -660,
      'Europe/London': 0,
      'Asia/Kolkata': -330,
    };
    expect(zone).not.toBe('');
    expect(new Date(2026, 0, 15, 12).getTimezoneOffset()).toBe(january[zone]);
  });

  it('has the day lengths this zone is known for', () => {
    const lengths: Record<string, [number, number, number, number][]> = {
      'America/New_York': [
        [2026, 2, 8, 23], // spring forward
        [2026, 10, 1, 25], // fall back
      ],
      'Australia/Sydney': [
        [2026, 9, 4, 23],
        [2026, 3, 5, 25],
      ],
      'Asia/Kolkata': [[2026, 2, 8, 24]],
      'Europe/London': [
        [2026, 2, 29, 23],
        [2026, 9, 25, 25],
      ],
    };
    for (const [y, m, d, hours] of lengths[zone] ?? []) expect(hoursInDay(y, m, d)).toBe(hours);
  });

  it('calendar-day maths ignores day length', () => {
    for (const [y, m, d] of [
      [2026, 2, 8],
      [2026, 10, 1],
      [2026, 9, 4],
      [2026, 3, 5],
      [2026, 2, 29],
      [2026, 9, 25],
    ]) {
      const date = toLocalDate(new Date(y, m, d, 12));
      expect(diffDays(addDays(date, -1), addDays(date, 1))).toBe(2);
      expect(toLocalDate(new Date(y, m, d, 23, 59))).toBe(date);
      expect(toLocalDate(new Date(y, m, d + 1, 0, 1))).toBe(addDays(date, 1));
    }
  });

  it('time to the next local midnight is positive and at most 25 hours, even on clock-change days', () => {
    for (const [y, m, d] of [
      [2026, 2, 8],
      [2026, 10, 1],
      [2026, 9, 4],
      [2026, 3, 5],
      [2026, 2, 29],
      [2026, 9, 25],
      [2026, 10, 27],
    ]) {
      for (const hour of [0, 1, 3, 12, 23]) {
        const ms = msUntilNextLocalMidnight(new Date(y, m, d, hour, 30));
        expect(ms).toBeGreaterThan(0);
        expect(ms).toBeLessThanOrEqual(25 * 3_600_000);
      }
    }
  });
});
