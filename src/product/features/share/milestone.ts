import { MILESTONE_DAYS, type MilestoneDay } from '../../config/calc';

export type MilestoneParams = { milestone: MilestoneDay; hoursWon: number; streakDays?: number };

type Raw = string | string[] | undefined;
const first = (value: Raw) => (Array.isArray(value) ? value[0] : value);

/** Validates route params for the milestone screen; anything unexpected returns null. */
export function parseMilestoneParams(raw: {
  day?: Raw;
  hours?: Raw;
  streak?: Raw;
}): MilestoneParams | null {
  const day = Number(first(raw.day));
  const hours = Number(first(raw.hours));
  const streakText = first(raw.streak);
  const streak = streakText === undefined ? undefined : Number(streakText);

  if (!(MILESTONE_DAYS as readonly number[]).includes(day)) return null;
  if (!Number.isFinite(hours) || hours < 0 || hours > 24 * 30) return null;
  return {
    milestone: day as MilestoneDay,
    hoursWon: hours,
    ...(streak !== undefined && Number.isFinite(streak) && streak > 0 && streak <= 30
      ? { streakDays: Math.floor(streak) }
      : {}),
  };
}
