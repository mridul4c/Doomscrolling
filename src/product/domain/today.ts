import type { LocalDate } from '@/core/time';
import { addDays } from '@/core/time';

import type { MilestoneDay } from '../config/calc';
import type { AppSnapshot } from '../data/appData';
import { milestoneToOffer } from './milestones';
import { planPosition, targetHoursForDay, type PlanState } from './planState';
import type { PlanDay } from './plan';
import { dailyHoursByDate, hoursWonBack, minutesSaved } from './progress';
import { phoneScore } from './score';
import { computeStreaks, type Streaks } from './streak';

export type TodayModel = {
  plan: PlanState;
  planDay: number;
  planComplete: boolean;
  /** Today's task; null once the plan is complete. */
  task: PlanDay | null;
  taskDone: boolean;
  baselineHours: number;
  targetHours: number;
  /** Today's screen time so far, if we know it (check-in or tracked). */
  usedHours: number | null;
  /** Where today's number came from: the phone, a manual check-in, or nowhere yet. */
  usedSource: 'tracked' | 'manual' | null;
  score: number | null;
  minutesSavedToday: number | null;
  streak: Streaks;
  hoursWon: number;
  urgesResistedToday: number;
  urgesResistedTotal: number;
  urgesLoggedTotal: number;
  milestone: MilestoneDay | null;
  /** No screen-time number for yesterday yet (offer a quick check-in). */
  canLogYesterday: boolean;
};

/** Everything the Today and Progress screens show, computed from stored data. Pure. */
export function buildTodayModel(snapshot: AppSnapshot, today: LocalDate): TodayModel | null {
  const { plan } = snapshot;
  if (!plan) return null;

  const position = planPosition(plan.startDate, today);
  const planComplete = position.status === 'complete';
  const completedDays = new Set(snapshot.completions.map((c) => c.planDay));
  const task = planComplete ? null : (plan.days.find((d) => d.day === position.day) ?? null);

  const hoursByDate = dailyHoursByDate(snapshot.usage);
  const usedHours = hoursByDate.get(today) ?? null;
  const targetHours = targetHoursForDay(plan, position.day);
  const yesterday = addDays(today, -1);

  return {
    plan,
    planDay: position.day,
    planComplete,
    task,
    taskDone: task ? completedDays.has(task.day) : false,
    baselineHours: plan.baselineHours,
    targetHours,
    usedHours,
    usedSource:
      usedHours === null
        ? null
        : snapshot.usage.some(
              (u) => u.localDate === today && u.packageName === '' && u.source === 'tracked',
            )
          ? 'tracked'
          : 'manual',
    score: usedHours === null ? null : phoneScore(usedHours, targetHours, plan.baselineHours),
    minutesSavedToday: minutesSaved(plan.baselineHours, usedHours),
    streak: computeStreaks(
      snapshot.completions.map((c) => c.completedOn),
      today,
    ),
    hoursWon: hoursWonBack(plan.baselineHours, hoursByDate, plan.startDate, today),
    urgesResistedToday: snapshot.urges.filter((u) => u.localDate === today && u.resisted).length,
    urgesResistedTotal: snapshot.urges.filter((u) => u.resisted).length,
    urgesLoggedTotal: snapshot.urges.length,
    milestone: milestoneToOffer(position.day, new Set(snapshot.handledMilestones)),
    canLogYesterday:
      yesterday >= plan.startDate && !hoursByDate.has(yesterday) && position.status === 'active',
  };
}
