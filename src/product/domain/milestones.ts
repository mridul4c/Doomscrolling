import { MILESTONE_DAYS, type MilestoneDay } from '../config/calc';

/** Milestones reached by `planDay` (highest first). */
export function reachedMilestones(planDay: number): MilestoneDay[] {
  return MILESTONE_DAYS.filter((m) => planDay >= m).reverse();
}

/** The milestone card to offer now: the highest one reached that has not been shared or dismissed. */
export function milestoneToOffer(
  planDay: number,
  handled: ReadonlySet<number>,
): MilestoneDay | null {
  return reachedMilestones(planDay).find((m) => !handled.has(m)) ?? null;
}
