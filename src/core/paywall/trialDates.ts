const DAY_MS = 24 * 60 * 60 * 1000;

/** The reminder goes out this many days before the trial ends (matches the reminder planner). */
export const REMINDER_DAYS_BEFORE = 1;

export type TrialDates = {
  /** Days from now until the reminder; null when the trial is too short for one. */
  reminderInDays: number | null;
  reminderAt: Date | null;
  endsInDays: number;
  endsAt: Date;
};

/** When a trial started right now would remind and end. Google Play counts full 24-hour days. */
export function trialDates(trialDays: number, now: Date): TrialDates {
  const at = (days: number) => new Date(now.getTime() + days * DAY_MS);
  const reminderInDays = trialDays - REMINDER_DAYS_BEFORE;
  const hasReminder = reminderInDays >= 1;
  return {
    reminderInDays: hasReminder ? reminderInDays : null,
    reminderAt: hasReminder ? at(reminderInDays) : null,
    endsInDays: trialDays,
    endsAt: at(trialDays),
  };
}

/** "Fri 1 Jan", in the phone's language. */
export function formatTrialDate(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}
