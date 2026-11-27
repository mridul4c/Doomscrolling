import { COMMITMENT_REDUCTION, DAYS_PER_WEEK, PLAN_DAYS } from '../config/calc';
import type { CommitmentId } from '../config/ids';

export type Targets = {
  /** Share of baseline cut by day 30. */
  reduction: number;
  dayThirtyHours: number;
  hoursWonPerWeek: number;
};

export function computeTargets(baselineHours: number, commitment: CommitmentId): Targets {
  const baseline = Math.max(0, baselineHours);
  const reduction = COMMITMENT_REDUCTION[commitment];
  const dayThirtyHours = baseline * (1 - reduction);
  return {
    reduction,
    dayThirtyHours,
    hoursWonPerWeek: (baseline - dayThirtyHours) * DAYS_PER_WEEK,
  };
}

/** Daily target for days 0..days: a straight glide from the baseline to the day-30 target. */
export function targetCurve(
  baselineHours: number,
  dayThirtyHours: number,
  days = PLAN_DAYS,
): number[] {
  return Array.from(
    { length: days + 1 },
    (_, day) => baselineHours + ((dayThirtyHours - baselineHours) * day) / days,
  );
}
