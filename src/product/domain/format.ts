import { addDays, atLocalTime, toLocalDate } from '@/core/time';

import { PLAN_DAYS } from '../config/calc';
import { spanUnits } from '../config/resultCopy';
import { formatDecimal } from './calc';

/** 45 → "45 min", 80 → "1 h 20 min", 120 → "2 h". */
export function formatMinutes(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** 3.6 → "3.6 h". */
export function formatHoursShort(hours: number): string {
  return `${formatDecimal(Math.max(0, hours))} h`;
}

/** 168 → "2h 48m", 45 → "45m", 120 → "2h". For tight spaces. */
export function formatMinutesCompact(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** 12.625 years → { value: "12.6", unit: "years" }; under a year switches to days. */
export function formatSpan(years: number): {
  amount: number;
  digits: number;
  value: string;
  unit: string;
} {
  if (years >= 1) {
    const value = formatDecimal(years);
    return {
      amount: years,
      digits: 1,
      value,
      unit: value === '1' ? spanUnits.yearOne : spanUnits.yearMany,
    };
  }
  const days = Math.max(0, Math.round(years * 365));
  return {
    amount: days,
    digits: 0,
    value: String(days),
    unit: days === 1 ? spanUnits.dayOne : spanUnits.dayMany,
  };
}

/** "28 Jan", in the phone's language. */
export function formatShortDate(date: Date): string {
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/** Day 30 of a plan that starts on `now`'s local date, e.g. "27 Jan". */
export function goalDateLabel(now: Date): string {
  const day30 = addDays(toLocalDate(now), PLAN_DAYS - 1);
  return formatShortDate(atLocalTime(day30, { hour: 12, minute: 0 }));
}
