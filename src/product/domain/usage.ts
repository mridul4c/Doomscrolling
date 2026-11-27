import type { LocalDate } from '@/core/time';

import { APP_PACKAGES, MIN_BASELINE_DAYS, MIN_VALID_DAY_MS } from '../config/usage';
import type { AppId } from '../config/ids';
import type { UsageRow } from './progress';

/** One day as the phone reported it (milliseconds of foreground time). */
export type UsageDay = {
  date: LocalDate;
  totalMs: number;
  perPackageMs: Record<string, number>;
};

const MS_PER_HOUR = 3_600_000;

/** Local midnight (ms) at the start of a calendar date. Built from local parts, so DST-safe. */
export function localMidnightMs(date: LocalDate): number {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

/**
 * The boundaries the native module needs for consecutive dates: the start of each day plus the
 * start of the day after the last one (n dates → n + 1 boundaries).
 */
export function dayBoundaries(dates: readonly LocalDate[]): number[] {
  if (dates.length === 0) return [];
  const last = dates[dates.length - 1];
  const [y, m, d] = last.split('-').map(Number);
  return [...dates.map(localMidnightMs), new Date(y, m - 1, d + 1).getTime()];
}

/** Package names for the apps the user picked (apps without a fixed package are skipped). */
export function packagesForApps(apps: readonly AppId[]): string[] {
  return [...new Set(apps.flatMap((app) => APP_PACKAGES[app] ?? []))];
}

/**
 * Rows to store for the days the phone reported: the day total (package '') and one row per
 * tracked app. Days with no usage are skipped, so an empty reading never overwrites a manual
 * check-in.
 */
export function usageRowsFromDays(days: readonly UsageDay[]): UsageRow[] {
  const rows: UsageRow[] = [];
  for (const day of days) {
    if (day.totalMs <= 0) continue;
    rows.push({ localDate: day.date, packageName: '', ms: day.totalMs, source: 'tracked' });
    for (const [packageName, ms] of Object.entries(day.perPackageMs)) {
      if (ms > 0) rows.push({ localDate: day.date, packageName, ms, source: 'tracked' });
    }
  }
  return rows;
}

/**
 * "Check my real number": the average daily hours over days the phone was really used (at least
 * 10 minutes), rounded to the nearest half hour. Null when there is not enough history.
 */
export function baselineFromDays(days: readonly UsageDay[]): number | null {
  const valid = days.filter((d) => d.totalMs >= MIN_VALID_DAY_MS);
  if (valid.length < MIN_BASELINE_DAYS) return null;
  const average = valid.reduce((sum, d) => sum + d.totalMs, 0) / valid.length / MS_PER_HOUR;
  return Math.round(average * 2) / 2;
}

export type AppUsageTotal = { app: AppId; hours: number; averageHours: number };

/**
 * Per-app hours over `dates` for the apps the user picked, biggest first. Apps with no tracked
 * time are left out.
 */
export function appUsageTotals(
  rows: readonly UsageRow[],
  apps: readonly AppId[],
  dates: readonly LocalDate[],
): AppUsageTotal[] {
  const inRange = new Set(dates);
  const totals: AppUsageTotal[] = [];
  for (const app of apps) {
    const packages = new Set(APP_PACKAGES[app] ?? []);
    if (packages.size === 0) continue;
    const ms = rows
      .filter(
        (r) => r.source === 'tracked' && packages.has(r.packageName) && inRange.has(r.localDate),
      )
      .reduce((sum, r) => sum + r.ms, 0);
    if (ms > 0) {
      const hours = ms / MS_PER_HOUR;
      totals.push({ app, hours, averageHours: hours / Math.max(1, dates.length) });
    }
  }
  return totals.sort((a, b) => b.hours - a.hours);
}
