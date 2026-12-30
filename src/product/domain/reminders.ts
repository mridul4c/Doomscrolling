import { fillTemplate } from '@/core/config';
import type { EntitlementStatus } from '@/core/entitlement';
import type { ScheduledReminder } from '@/core/notifications';
import {
  addDays,
  atLocalTime,
  diffDays,
  toLocalDate,
  type ClockTime,
  type LocalDate,
} from '@/core/time';

import { PLAN_DAYS } from '../config/calc';
import { reminderCopy } from '../config/reminderCopy';
import {
  MIN_LEAD_MS,
  REMINDER_CHANNELS,
  REMINDER_HORIZON_DAYS,
  START_REMINDER_DAYS,
  START_REMINDER_TIME,
  TRIAL_REMINDER_LEAD_MS,
} from '../config/reminders';
import type { PlanState } from './planState';

export type ReminderPrefs = { enabled: boolean; morning: ClockTime; evening: ClockTime };

export type ReminderPlanInput = {
  now: Date;
  today: LocalDate;
  plan: PlanState | null;
  prefs: ReminderPrefs;
  /** Today's task is already marked done. */
  taskDoneToday: boolean;
  /** Today's screen time is already known (tracked or logged). */
  usageKnownToday: boolean;
  trial: { status: EntitlementStatus; expiresAt: Date | null; willRenew: boolean | null };
  /** Set while the user has finished the quiz but not started: when, and their Day 1 task. */
  waiting?: { since: Date; firstTask: string };
};

export const dailyReminderId = (date: LocalDate) => `daily:${date}`;
export const eveningReminderId = (date: LocalDate) => `evening:${date}`;
export const TRIAL_REMINDER_ID = 'trial-end';
export const startReminderId = (day: number) => `start:${day}`;

/**
 * Every notification the app wants on the phone right now, soonest first.
 *
 * - Daily task reminder and evening check-in for the next week of the 30-day plan, in the
 *   user's local time. Today's are skipped once they have no point: the task is done (morning),
 *   or the task is done and the screen time is known (evening).
 * - Two "your plan is ready" reminders if the user finished the quiz but has not started.
 * - One reminder the day before a free trial ends, unless the user already cancelled it.
 * `prefs.enabled` only affects the daily ones: the trial notice is a billing heads-up.
 */
export function planReminders(input: ReminderPlanInput): ScheduledReminder[] {
  const { now, today, plan, prefs } = input;
  const earliest = now.getTime() + MIN_LEAD_MS;
  const out: ScheduledReminder[] = [];

  if (plan && prefs.enabled) {
    for (let offset = 0; offset < REMINDER_HORIZON_DAYS; offset++) {
      const date = addDays(today, offset);
      const day = diffDays(plan.startDate, date) + 1;
      if (day < 1 || day > PLAN_DAYS) continue;
      const task = plan.days[day - 1];
      const isToday = offset === 0;

      const morningAt = atLocalTime(date, prefs.morning);
      if (morningAt.getTime() >= earliest && !(isToday && input.taskDoneToday)) {
        out.push({
          id: dailyReminderId(date),
          at: morningAt,
          channelId: REMINDER_CHANNELS.daily.id,
          title: fillTemplate(reminderCopy.morning.title, { day, task: task?.title ?? '' }),
          body: reminderCopy.morning.body,
          data: { kind: 'daily', day },
        });
      }

      const eveningAt = atLocalTime(date, prefs.evening);
      const eveningPointless = isToday && input.taskDoneToday && input.usageKnownToday;
      if (eveningAt.getTime() >= earliest && !eveningPointless) {
        out.push({
          id: eveningReminderId(date),
          at: eveningAt,
          channelId: REMINDER_CHANNELS.daily.id,
          title: reminderCopy.evening.title,
          body: reminderCopy.evening.body,
          data: { kind: 'evening', day },
        });
      }
    }
  }

  if (input.waiting && prefs.enabled) {
    const { since, firstTask } = input.waiting;
    for (const day of START_REMINDER_DAYS) {
      const at = atLocalTime(addDays(toLocalDate(since), day), START_REMINDER_TIME);
      if (at.getTime() < earliest) continue;
      out.push({
        id: startReminderId(day),
        at,
        channelId: REMINDER_CHANNELS.daily.id,
        title: reminderCopy.start.title,
        body: fillTemplate(reminderCopy.start.body, { task: firstTask }),
        data: { kind: 'start' },
      });
    }
  }

  const { status, expiresAt, willRenew } = input.trial;
  if (status === 'trial' && expiresAt && willRenew !== false) {
    const at = new Date(expiresAt.getTime() - TRIAL_REMINDER_LEAD_MS);
    if (at.getTime() >= earliest) {
      out.push({
        id: TRIAL_REMINDER_ID,
        at,
        channelId: REMINDER_CHANNELS.subscription.id,
        title: reminderCopy.trial.title,
        body: reminderCopy.trial.body,
        data: { kind: 'trial' },
      });
    }
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime());
}
