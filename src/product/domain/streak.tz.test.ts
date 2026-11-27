import { toLocalDate } from '@/core/time';

import { computeStreaks } from './streak';

// Runs once per time zone (see scripts/test-tz.mjs).
const zone = process.env.TZ ?? '';

describe(`streaks in ${zone || '(no TZ set)'}`, () => {
  it('a streak is never broken by a 23- or 25-hour day', () => {
    // Late-evening completions on consecutive days around the clock changes of every zone we test.
    const run = (y: number, m: number, d: number) =>
      [0, 1, 2, 3].map((i) => toLocalDate(new Date(y, m, d + i, 23, 50)));
    for (const [y, m, d] of [
      [2026, 2, 7], // US spring forward
      [2026, 9, 31], // US fall back
      [2026, 9, 3], // Sydney spring forward
      [2026, 3, 4], // Sydney fall back
      [2026, 2, 28], // UK spring forward
      [2026, 9, 24], // UK fall back
    ] as const) {
      const dates = run(y, m, d);
      expect(computeStreaks(dates, dates[3])).toMatchObject({ current: 4, longest: 4 });
    }
  });

  it('a completion just after midnight belongs to the new day', () => {
    const justAfterMidnight = toLocalDate(new Date(2026, 10, 28, 0, 10));
    expect(justAfterMidnight).toBe('2026-11-28');
    expect(computeStreaks([justAfterMidnight], '2026-11-27').completedToday).toBe(false);
    expect(computeStreaks([justAfterMidnight], '2026-11-28').completedToday).toBe(true);
  });
});
