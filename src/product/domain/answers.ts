import type { Answers } from '@/core/onboarding';

import { SCREEN_TIME_SLIDER } from '../config/calc';
import {
  AGE_RANGES,
  APPS,
  COMMITMENTS,
  FEELINGS,
  GOALS,
  PAST_ATTEMPTS,
  SCROLL_WINDOWS,
  STEP,
  TIME_BACK,
  type AdultAgeRangeId,
  type AppId,
  type CommitmentId,
  type FeelingId,
  type GoalId,
  type PastAttemptId,
  type ScrollWindowId,
  type TimeBackId,
} from '../config/ids';

/** The quiz answers in typed form. Unknown or missing answers fall back to safe defaults. */
export type QuizProfile = {
  ageRange: AdultAgeRangeId;
  dailyHours: number;
  scrollWindows: ScrollWindowId[];
  apps: AppId[];
  feeling: FeelingId;
  timeBack: TimeBackId[];
  goal: GoalId;
  pastAttempt: PastAttemptId;
  commitment: CommitmentId;
};

export const PROFILE_DEFAULTS: QuizProfile = {
  ageRange: '25_34',
  dailyHours: SCREEN_TIME_SLIDER.defaultValue,
  scrollWindows: [],
  apps: [],
  feeling: 'okay',
  timeBack: [],
  goal: 'cut_scrolling',
  pastAttempt: 'never',
  commitment: 'serious',
};

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function pickMany<T extends string>(value: unknown, allowed: readonly T[]): T[] {
  return Array.isArray(value)
    ? value.filter((v): v is T => (allowed as readonly string[]).includes(v))
    : [];
}

export function parseQuizProfile(answers: Answers): QuizProfile {
  const adultRanges = AGE_RANGES.filter((r): r is AdultAgeRangeId => r !== 'under_18');
  const hours = answers[STEP.screenTime];
  return {
    ageRange: pick(answers[STEP.age], adultRanges, PROFILE_DEFAULTS.ageRange),
    dailyHours:
      typeof hours === 'number' && Number.isFinite(hours)
        ? Math.min(SCREEN_TIME_SLIDER.max, Math.max(SCREEN_TIME_SLIDER.min, hours))
        : PROFILE_DEFAULTS.dailyHours,
    scrollWindows: pickMany(answers[STEP.scrollWindows], SCROLL_WINDOWS),
    apps: pickMany(answers[STEP.apps], APPS),
    feeling: pick(answers[STEP.feeling], FEELINGS, PROFILE_DEFAULTS.feeling),
    timeBack: pickMany(answers[STEP.timeBack], TIME_BACK),
    goal: pick(answers[STEP.goal], GOALS, PROFILE_DEFAULTS.goal),
    pastAttempt: pick(answers[STEP.pastAttempts], PAST_ATTEMPTS, PROFILE_DEFAULTS.pastAttempt),
    commitment: pick(answers[STEP.commitment], COMMITMENTS, PROFILE_DEFAULTS.commitment),
  };
}
