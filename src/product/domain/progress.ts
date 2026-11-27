import { addDays, lastDates, type LocalDate } from '@/core/time';

export type UsageRow = {
  localDate: LocalDate;
  /** '' is the day's total across all apps. */
  packageName: string;
  ms: number;
  source: 'tracked' | 'manual';
};

const MS_PER_HOUR = 3_600_000;

/**
 * Total hours per date. A tracked total (from the phone) beats a manual check-in for the same
 * day. Per-app rows are ignored here.
 */
export function dailyHoursByDate(rows: UsageRow[]): Map<LocalDate, number> {
  const tracked = new Map<LocalDate, number>();
  const manual = new Map<LocalDate, number>();
  for (const row of rows) {
    if (row.packageName !== '') continue;
    (row.source === 'tracked' ? tracked : manual).set(row.localDate, row.ms / MS_PER_HOUR);
  }
  return new Map([...manual, ...tracked]);
}

/**
 * Hours won back: for every day with data, the baseline minus what was actually used (never
 * negative). Days with no data count for nothing, so the number is never inflated.
 */
export function hoursWonBack(
  baselineHours: number,
  hoursByDate: ReadonlyMap<LocalDate, number>,
  from: LocalDate,
  to: LocalDate,
): number {
  let total = 0;
  for (const [date, hours] of hoursByDate) {
    if (date < from || date > to) continue;
    total += Math.max(0, baselineHours - hours);
  }
  return total;
}

export type WeekBar = { date: LocalDate; hours: number | null; isToday: boolean };

/** The last 7 days (ending today) as chart bars; days without data have `hours: null`. */
export function weekBars(today: LocalDate, hoursByDate: ReadonlyMap<LocalDate, number>): WeekBar[] {
  return lastDates(today, 7).map((date) => ({
    date,
    hours: hoursByDate.get(date) ?? null,
    isToday: date === today,
  }));
}

/** Minutes saved against the baseline on a day with a known total. Null when there is no data. */
export function minutesSaved(baselineHours: number, usedHours: number | null): number | null {
  if (usedHours === null) return null;
  return Math.max(0, Math.round((baselineHours - usedHours) * 60));
}

/** Yesterday's date, used to offer a missed check-in. */
export const yesterdayOf = (today: LocalDate): LocalDate => addDays(today, -1);
