import { SCORE_AT_BASELINE, SCORE_ZERO_MULTIPLE } from '../config/calc';

/**
 * Phone score, 0–100, from the day's screen time against its target:
 *   at or under target → 100;  at the baseline → 50;  at 1.5 × baseline or more → 0;
 * straight lines in between. Pure and live: it falls as the day's usage grows.
 */
export function phoneScore(usedHours: number, targetHours: number, baselineHours: number): number {
  if (!Number.isFinite(usedHours) || usedHours < 0) return 0;
  const target = Math.max(0, targetHours);
  if (usedHours <= target) return 100;

  // The baseline must sit above the target for the first segment to make sense.
  const baseline = Math.max(baselineHours, target + 0.01);
  if (usedHours <= baseline) {
    return Math.round(
      100 - (100 - SCORE_AT_BASELINE) * ((usedHours - target) / (baseline - target)),
    );
  }

  const zeroAt = baseline * SCORE_ZERO_MULTIPLE;
  if (usedHours >= zeroAt) return 0;
  return Math.round(SCORE_AT_BASELINE * ((zeroAt - usedHours) / (zeroAt - baseline)));
}
