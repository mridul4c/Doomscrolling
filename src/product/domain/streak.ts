import { addDays, type LocalDate } from '@/core/time';

export type Streaks = {
  /** Consecutive days ending today, or yesterday while today is still open. */
  current: number;
  longest: number;
  completedToday: boolean;
};

/**
 * Streaks from the dates on which a day's task was completed. A day only counts when it is
 * marked done. The current streak stays alive through today until the day ends.
 */
export function computeStreaks(completedDates: Iterable<LocalDate>, today: LocalDate): Streaks {
  const set = new Set(completedDates);
  const completedToday = set.has(today);

  // Longest run anywhere: start counting at each date whose previous day is missing.
  let longest = 0;
  for (const date of set) {
    if (set.has(addDays(date, -1))) continue;
    let length = 1;
    while (set.has(addDays(date, length))) length += 1;
    longest = Math.max(longest, length);
  }

  let cursor = completedToday ? today : addDays(today, -1);
  let current = 0;
  while (set.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  return { current, longest, completedToday };
}
