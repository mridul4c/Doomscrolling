import { addDays, diffDays, isLocalDate, lastDates, toLocalDate, weekdayIndex } from './dates';

describe('toLocalDate', () => {
  it('formats the local calendar date', () => {
    expect(toLocalDate(new Date(2026, 10, 27, 0, 5))).toBe('2026-11-27');
    expect(toLocalDate(new Date(2026, 10, 27, 23, 55))).toBe('2026-11-27');
    expect(toLocalDate(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01');
  });
});

describe('date arithmetic on calendar dates', () => {
  it('adds and subtracts days across month, year and leap boundaries', () => {
    expect(addDays('2026-11-27', 4)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-11-27', 0)).toBe('2026-11-27');
  });

  it('counts whole days between dates', () => {
    expect(diffDays('2026-11-27', '2026-11-27')).toBe(0);
    expect(diffDays('2026-11-27', '2026-12-27')).toBe(30);
    expect(diffDays('2026-12-01', '2026-11-27')).toBe(-4);
    expect(diffDays('2027-02-28', '2028-02-29')).toBe(366);
  });

  it('knows the weekday', () => {
    expect(weekdayIndex('2026-11-27')).toBe(5); // Friday
    expect(weekdayIndex('2026-11-29')).toBe(0); // Sunday
  });

  it('lists the last N dates oldest first', () => {
    expect(lastDates('2026-12-02', 4)).toEqual([
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
    ]);
    expect(lastDates('2026-12-02', 1)).toEqual(['2026-12-02']);
  });

  it('validates real calendar dates only', () => {
    expect(isLocalDate('2026-11-27')).toBe(true);
    expect(isLocalDate('2026-02-30')).toBe(false);
    expect(isLocalDate('2026-13-01')).toBe(false);
    expect(isLocalDate('27-11-2026')).toBe(false);
    expect(isLocalDate(20261127)).toBe(false);
    expect(() => addDays('nope', 1)).toThrow();
  });
});
