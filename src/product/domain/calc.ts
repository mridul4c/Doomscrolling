import { fillTemplate } from '@/core/config';

import {
  AGE_MIDPOINTS,
  DAYS_PER_YEAR,
  GOAL_EQUIVALENTS,
  HOURS_PER_DAY,
  LIFE_EXPECTANCY,
  MIN_REMAINING_YEARS,
  YEARS_BUCKET_SIZE,
} from '../config/calc';
import type { AdultAgeRangeId, TimeBackId } from '../config/ids';

function clampHours(hours: number): number {
  return Number.isFinite(hours) ? Math.min(HOURS_PER_DAY, Math.max(0, hours)) : 0;
}

/** remaining_years = LIFE_EXPECTANCY - age_midpoint (never below MIN_REMAINING_YEARS). */
export function remainingYears(ageRange: AdultAgeRangeId): number {
  return Math.max(MIN_REMAINING_YEARS, LIFE_EXPECTANCY - AGE_MIDPOINTS[ageRange]);
}

/** years_on_phone = daily_hours × remaining_years / 24 */
export function yearsOnPhone(dailyHours: number, ageRange: AdultAgeRangeId): number {
  return (clampHours(dailyHours) * remainingYears(ageRange)) / HOURS_PER_DAY;
}

/** Whole days of phone time in a year: daily_hours × 365 / 24 */
export function daysPerYear(dailyHours: number): number {
  return (clampHours(dailyHours) * DAYS_PER_YEAR) / HOURS_PER_DAY;
}

export type ShockResult = {
  remainingYears: number;
  yearsOnPhone: number;
  daysPerYear: number;
  hoursPerYear: number;
};

export function computeShockResult(input: {
  dailyHours: number;
  ageRange: AdultAgeRangeId;
}): ShockResult {
  const hours = clampHours(input.dailyHours);
  return {
    remainingYears: remainingYears(input.ageRange),
    yearsOnPhone: yearsOnPhone(hours, input.ageRange),
    daysPerYear: daysPerYear(hours),
    hoursPerYear: hours * DAYS_PER_YEAR,
  };
}

export type GoalEquivalentResult = { goal: TimeBackId; count: number; text: string };

/** "train for 3 marathons", based on the user's first "time back" choice. */
export function goalEquivalent(
  dailyHours: number,
  timeBack: readonly TimeBackId[],
  fallback: TimeBackId = 'reading',
): GoalEquivalentResult {
  const goal = timeBack[0] ?? fallback;
  const spec = GOAL_EQUIVALENTS[goal];
  const count = Math.max(
    1,
    Math.floor((clampHours(dailyHours) * DAYS_PER_YEAR) / spec.hoursPerUnit),
  );
  return { goal, count, text: fillTemplate(count === 1 ? spec.one : spec.many, { n: count }) };
}

export type Reclaimed = {
  /** Years of remaining life won back if the day-30 goal is reached and kept. */
  years: number;
  /** Of the years on the phone, what would still go to it. */
  yearsStillOnPhone: number;
  daysPerYear: number;
  hoursPerDay: number;
  equivalent: GoalEquivalentResult;
};

/**
 * The other half of the shock result: what the user's own day-30 goal is worth. Plain arithmetic
 * on their answers, so the copy must say "if you reach your goal and keep it".
 */
export function computeReclaimed(input: {
  dailyHours: number;
  goalHours: number;
  ageRange: AdultAgeRangeId;
  timeBack: readonly TimeBackId[];
}): Reclaimed {
  const hoursPerDay = Math.max(0, clampHours(input.dailyHours) - clampHours(input.goalHours));
  const total = yearsOnPhone(input.dailyHours, input.ageRange);
  const years = yearsOnPhone(hoursPerDay, input.ageRange);
  // Never round a small win up to "1 marathon": fall back to something the hours really cover.
  const wanted = input.timeBack[0];
  const fits =
    wanted !== undefined && hoursPerDay * DAYS_PER_YEAR >= GOAL_EQUIVALENTS[wanted].hoursPerUnit;
  return {
    years,
    yearsStillOnPhone: Math.max(0, total - years),
    daysPerYear: daysPerYear(hoursPerDay),
    hoursPerDay,
    equivalent: goalEquivalent(hoursPerDay, fits ? [wanted] : ['reading']),
  };
}

/** Lower bound of the bucket containing `years`; the only years figure analytics may see. */
export function yearsBucket(years: number, size: number = YEARS_BUCKET_SIZE): number {
  return Math.floor(Math.max(0, years) / size) * size;
}

/** One decimal, no trailing ".0": 12.6 → "12.6", 12.04 → "12". */
export function formatDecimal(value: number, digits = 1): string {
  const fixed = value.toFixed(digits);
  return fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
}
