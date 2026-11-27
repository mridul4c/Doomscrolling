import { dayBoundaries } from './usage';

// Runs once per time zone (see scripts/test-tz.mjs).
const HOUR = 3_600_000;
const gaps = (dates: string[]) => {
  const b = dayBoundaries(dates);
  return b.slice(1).map((v, i) => (v - b[i]) / HOUR);
};

describe(`day boundaries in ${process.env.TZ}`, () => {
  it('cut clock-change days at the right length', () => {
    switch (process.env.TZ) {
      case 'America/New_York':
        expect(gaps(['2026-03-07', '2026-03-08', '2026-03-09'])).toEqual([24, 23, 24]);
        expect(gaps(['2026-10-31', '2026-11-01', '2026-11-02'])).toEqual([24, 25, 24]);
        break;
      case 'Australia/Sydney':
        expect(gaps(['2026-10-03', '2026-10-04', '2026-10-05'])).toEqual([24, 23, 24]);
        expect(gaps(['2026-04-04', '2026-04-05', '2026-04-06'])).toEqual([24, 25, 24]);
        break;
      case 'Europe/London':
        expect(gaps(['2026-03-28', '2026-03-29', '2026-03-30'])).toEqual([24, 23, 24]);
        expect(gaps(['2026-10-24', '2026-10-25', '2026-10-26'])).toEqual([24, 25, 24]);
        break;
      default:
        expect(gaps(['2026-03-07', '2026-03-08', '2026-03-09'])).toEqual([24, 24, 24]);
    }
  });

  it('always has one more boundary than days, strictly increasing', () => {
    const b = dayBoundaries(['2026-03-08', '2026-03-09', '2026-03-10', '2026-03-11']);
    expect(b).toHaveLength(5);
    for (let i = 1; i < b.length; i++) expect(b[i]).toBeGreaterThan(b[i - 1]);
  });
});
