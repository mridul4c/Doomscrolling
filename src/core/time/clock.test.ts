import {
  atLocalTime,
  clockToMinutes,
  formatClock,
  isClockTime,
  minutesToClock,
  stepClock,
} from './clock';

describe('clock helpers', () => {
  it('converts between minutes and clock times, wrapping around midnight', () => {
    expect(clockToMinutes({ hour: 8, minute: 30 })).toBe(510);
    expect(minutesToClock(510)).toEqual({ hour: 8, minute: 30 });
    expect(minutesToClock(1440 + 30)).toEqual({ hour: 0, minute: 30 });
    expect(minutesToClock(-30)).toEqual({ hour: 23, minute: 30 });
  });

  it('steps in either direction and stays inside the limits', () => {
    const min = { hour: 5, minute: 0 };
    const max = { hour: 11, minute: 30 };
    expect(stepClock({ hour: 8, minute: 0 }, 30, min, max)).toEqual({ hour: 8, minute: 30 });
    expect(stepClock({ hour: 8, minute: 0 }, -30, min, max)).toEqual({ hour: 7, minute: 30 });
    expect(stepClock({ hour: 5, minute: 0 }, -30, min, max)).toEqual(min);
    expect(stepClock({ hour: 11, minute: 30 }, 30, min, max)).toEqual(max);
  });

  it('formats 12-hour and 24-hour clocks', () => {
    expect(formatClock({ hour: 8, minute: 0 }, false)).toBe('8:00 AM');
    expect(formatClock({ hour: 0, minute: 5 }, false)).toBe('12:05 AM');
    expect(formatClock({ hour: 12, minute: 30 }, false)).toBe('12:30 PM');
    expect(formatClock({ hour: 20, minute: 30 }, false)).toBe('8:30 PM');
    expect(formatClock({ hour: 8, minute: 0 }, true)).toBe('08:00');
    expect(formatClock({ hour: 20, minute: 30 }, true)).toBe('20:30');
  });

  it('validates clock times', () => {
    expect(isClockTime({ hour: 8, minute: 30 })).toBe(true);
    for (const bad of [
      null,
      5,
      {},
      { hour: 24, minute: 0 },
      { hour: 8, minute: 60 },
      { hour: 8.5, minute: 0 },
      { hour: '8', minute: 0 },
    ]) {
      expect(isClockTime(bad)).toBe(false);
    }
  });

  it('builds an instant from a local date and a time', () => {
    const at = atLocalTime('2026-11-27', { hour: 8, minute: 30 });
    expect([at.getFullYear(), at.getMonth(), at.getDate(), at.getHours(), at.getMinutes()]).toEqual(
      [2026, 10, 27, 8, 30],
    );
  });
});
