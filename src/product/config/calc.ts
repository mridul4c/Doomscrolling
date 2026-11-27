import type { AdultAgeRangeId, CommitmentId, TimeBackId } from './ids';

/** Constants for the shock result and the plan targets. Tune here; the logic lives in domain/. */

export const LIFE_EXPECTANCY = 80;
/** Guards the formula against ranges near or past life expectancy (e.g. 65+). */
export const MIN_REMAINING_YEARS = 5;
export const HOURS_PER_DAY = 24;
export const DAYS_PER_YEAR = 365;

/** Midpoint of each age range, used for `remaining_years = LIFE_EXPECTANCY - age_midpoint`. */
export const AGE_MIDPOINTS: Record<AdultAgeRangeId, number> = {
  '18_24': 21,
  '25_34': 29.5,
  '35_44': 39.5,
  '45_54': 49.5,
  '55_64': 59.5,
  '65_plus': 70,
};

/** Daily-hours slider. `max` is shown as "12+". */
export const SCREEN_TIME_SLIDER = { min: 1, max: 12, step: 0.5, defaultValue: 5 } as const;

/** Analytics sends years in buckets of this width, never the exact figure. */
export const YEARS_BUCKET_SIZE = 2;

export type GoalEquivalent = {
  /** Hours of one year's phone time needed per unit. Rough approximations: keep copy as "enough time to…". */
  hoursPerUnit: number;
  one: string;
  many: string;
};

/**
 * "That's enough time every year to {one|many}". Keep hoursPerUnit <= 365 so the minimum
 * slider value (1 h/day) still yields at least one unit.
 */
export const GOAL_EQUIVALENTS: Record<TimeBackId, GoalEquivalent> = {
  fitness: { hoursPerUnit: 100, one: 'train for {n} marathon', many: 'train for {n} marathons' },
  learning: {
    hoursPerUnit: 200,
    one: 'learn the basics of {n} new language',
    many: 'learn the basics of {n} new languages',
  },
  family: {
    hoursPerUnit: 16,
    one: 'spend {n} full day with the people who matter',
    many: 'spend {n} full days with the people who matter',
  },
  side_project: {
    hoursPerUnit: 100,
    one: 'build and launch {n} side project',
    many: 'build and launch {n} side projects',
  },
  sleep: {
    hoursPerUnit: 8,
    one: 'add {n} full night of sleep',
    many: 'add {n} full nights of sleep',
  },
  reading: { hoursPerUnit: 7, one: 'read {n} book', many: 'read {n} books' },
};

/** Share of today's screen time cut by day 30, by commitment level. */
export const COMMITMENT_REDUCTION: Record<CommitmentId, number> = {
  casual: 0.25,
  serious: 0.4,
  all_in: 0.55,
};

export const PLAN_DAYS = 30;
export const DAYS_PER_WEEK = 7;

/** Days on which the app offers a milestone share card. */
export const MILESTONE_DAYS = [7, 14, 30] as const;
export type MilestoneDay = (typeof MILESTONE_DAYS)[number];

/** Phone score: 100 at or under today's target, this at the baseline, 0 at ZERO_MULTIPLE × baseline. */
export const SCORE_AT_BASELINE = 50;
export const SCORE_ZERO_MULTIPLE = 1.5;

/** The urge exercise: a 60-second paced-breathing pause. One cycle is in + hold + out. */
export const URGE_EXERCISE_SECONDS = 60;
export const BREATH = { inhaleMs: 4000, holdMs: 1000, exhaleMs: 5000 } as const;
