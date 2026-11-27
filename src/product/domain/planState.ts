import type { LocalDate } from '@/core/time';
import { diffDays } from '@/core/time';

import { PLAN_DAYS } from '../config/calc';
import type { CommitmentId } from '../config/ids';
import { FALLBACK_TIME_BACK_STEP, TIME_BACK_STEPS } from '../config/planTasks';
import type { QuizProfile } from './answers';
import { buildPlan, type PlanDay } from './plan';
import { computeTargets, targetCurve } from './target';

/** Everything about the user's 30 days that is fixed when the plan starts. */
export type PlanState = {
  version: 1;
  startDate: LocalDate;
  baselineHours: number;
  commitment: CommitmentId;
  dayThirtyHours: number;
  /** A small action for the urge exercise ("a 10-minute walk or workout"). */
  redirectStep: string;
  /** A snapshot, so an app update that rewords tasks never changes a plan in progress. */
  days: PlanDay[];
};

export function createPlanState(profile: QuizProfile, startDate: LocalDate): PlanState {
  const targets = computeTargets(profile.dailyHours, profile.commitment);
  const timeBack = profile.timeBack[0];
  return {
    version: 1,
    startDate,
    baselineHours: profile.dailyHours,
    commitment: profile.commitment,
    dayThirtyHours: targets.dayThirtyHours,
    redirectStep: timeBack ? TIME_BACK_STEPS[timeBack] : FALLBACK_TIME_BACK_STEP,
    days: buildPlan(profile),
  };
}

export type PlanPosition = { status: 'active'; day: number } | { status: 'complete'; day: number };

/** Plan day N is the Nth calendar day since the start. Past day 30 the plan is complete. */
export function planPosition(startDate: LocalDate, today: LocalDate): PlanPosition {
  const day = Math.max(1, diffDays(startDate, today) + 1); // a clock set back never goes before day 1
  return day > PLAN_DAYS ? { status: 'complete', day: PLAN_DAYS } : { status: 'active', day };
}

/** The daily screen-time target for plan day `day` (a straight glide from baseline to day 30). */
export function targetHoursForDay(plan: PlanState, day: number): number {
  const curve = targetCurve(plan.baselineHours, plan.dayThirtyHours);
  return curve[Math.min(PLAN_DAYS, Math.max(0, day))];
}

export type DayStatus = 'done' | 'today' | 'missed' | 'locked';

/** Status of every plan day, for the plan screen. */
export function dayStatuses(
  position: PlanPosition,
  completedDays: ReadonlySet<number>,
): { day: number; status: DayStatus }[] {
  return Array.from({ length: PLAN_DAYS }, (_, i) => {
    const day = i + 1;
    if (completedDays.has(day)) return { day, status: 'done' as const };
    if (position.status === 'complete') return { day, status: 'missed' as const };
    if (day === position.day) return { day, status: 'today' as const };
    return { day, status: day < position.day ? ('missed' as const) : ('locked' as const) };
  });
}
