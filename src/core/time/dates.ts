/**
 * Calendar-date helpers. Dates are plain 'YYYY-MM-DD' strings in the device's local time, so
 * counting days never depends on the length of a day (daylight-saving changes, time zones).
 */
export type LocalDate = string;

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** The user's local calendar date for an instant. */
export function toLocalDate(date: Date): LocalDate {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** UTC midnight of a local date: a stable number to do whole-day arithmetic on. */
function utcDay(date: LocalDate): number {
  const match = PATTERN.exec(date);
  if (!match) throw new Error(`Invalid local date: ${date}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function isLocalDate(value: unknown): value is LocalDate {
  if (typeof value !== 'string' || !PATTERN.test(value)) return false;
  return toIso(utcDay(value)) === value; // rejects 2026-02-30 and friends
}

function toIso(utcMs: number): LocalDate {
  const d = new Date(utcMs);
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return toIso(utcDay(date) + days * 86_400_000);
}

/** Whole calendar days from `from` to `to` (negative if `to` is earlier). */
export function diffDays(from: LocalDate, to: LocalDate): number {
  return Math.round((utcDay(to) - utcDay(from)) / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayIndex(date: LocalDate): number {
  return new Date(utcDay(date)).getUTCDay();
}

/** The last `count` dates ending at `end`, oldest first. */
export function lastDates(end: LocalDate, count: number): LocalDate[] {
  return Array.from({ length: count }, (_, i) => addDays(end, i - (count - 1)));
}

/** Milliseconds until the next local midnight (correct on 23- and 25-hour days). */
export function msUntilNextLocalMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(1, next.getTime() - now.getTime());
}
