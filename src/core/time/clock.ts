import type { LocalDate } from './dates';

/** A wall-clock time of day, in the device's local time. */
export type ClockTime = { hour: number; minute: number };

export const clockToMinutes = (t: ClockTime): number => t.hour * 60 + t.minute;

export function minutesToClock(minutes: number): ClockTime {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return { hour: Math.floor(m / 60), minute: m % 60 };
}

/** Moves a time by `deltaMinutes`, staying inside [min, max]. */
export function stepClock(
  time: ClockTime,
  deltaMinutes: number,
  min: ClockTime,
  max: ClockTime,
): ClockTime {
  const next = clockToMinutes(time) + deltaMinutes;
  return minutesToClock(Math.min(clockToMinutes(max), Math.max(clockToMinutes(min), next)));
}

export function isClockTime(value: unknown): value is ClockTime {
  if (typeof value !== 'object' || value === null) return false;
  const { hour, minute } = value as Record<string, unknown>;
  return (
    Number.isInteger(hour) &&
    Number.isInteger(minute) &&
    (hour as number) >= 0 &&
    (hour as number) <= 23 &&
    (minute as number) >= 0 &&
    (minute as number) <= 59
  );
}

/** "8:30 AM", or "08:30" on a 24-hour clock. */
export function formatClock(time: ClockTime, use24Hour: boolean): string {
  const mm = String(time.minute).padStart(2, '0');
  if (use24Hour) return `${String(time.hour).padStart(2, '0')}:${mm}`;
  const hour12 = time.hour % 12 === 0 ? 12 : time.hour % 12;
  return `${hour12}:${mm} ${time.hour < 12 ? 'AM' : 'PM'}`;
}

/**
 * The instant a local date reaches a wall-clock time. A time that does not exist that day
 * (the hour skipped when clocks go forward) lands just after the gap, like the system clock.
 */
export function atLocalTime(date: LocalDate, time: ClockTime): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, time.hour, time.minute, 0, 0);
}
