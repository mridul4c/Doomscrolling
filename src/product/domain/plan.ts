import { fillTemplate } from '@/core/config';

import { PLAN_DAYS } from '../config/calc';
import type { CommitmentId } from '../config/ids';
import {
  APP_NAMES,
  FALLBACK_APP_NAME,
  FALLBACK_TIME_BACK_STEP,
  planSlots,
  TIME_BACK_STEPS,
  type DaySlot,
  type TaskTemplate,
} from '../config/planTasks';
import type { QuizProfile } from './answers';

export type PlanDay = {
  day: number;
  taskId: string;
  title: string;
  detail: string;
  minutes?: number;
};

const SCORE = { goal: 3, scrollWindow: 2, app: 2 } as const;
const PREFERRED_DIFFICULTY: Record<CommitmentId, number> = { casual: 1, serious: 2, all_in: 3 };

/** How well a task's tags match the user's answers. Untagged tasks score 0 (the default). */
export function scoreTask(task: TaskTemplate, profile: QuizProfile): number {
  const { match } = task;
  if (!match) return 0;
  let score = 0;
  if (match.goals?.includes(profile.goal)) score += SCORE.goal;
  if (match.scrollWindows?.some((w) => profile.scrollWindows.includes(w)))
    score += SCORE.scrollWindow;
  if (match.apps?.some((a) => profile.apps.includes(a))) score += SCORE.app;
  return score;
}

/**
 * Picks the day's task. Tagged variants only qualify when the answers match their tags; the
 * best score wins, ties go to the difficulty closest to the user's commitment, then config
 * order. A slot whose options are all tagged shows its first match, or its first option.
 */
export function pickTask(slot: DaySlot, profile: QuizProfile): TaskTemplate {
  const qualified = slot.options.filter((o) => !o.match || scoreTask(o, profile) > 0);
  const pool = qualified.length > 0 ? qualified : slot.options;
  const preferred = PREFERRED_DIFFICULTY[profile.commitment];

  let best = pool[0];
  let bestScore = scoreTask(best, profile);
  for (const option of pool.slice(1)) {
    const score = scoreTask(option, profile);
    const closer = Math.abs(option.difficulty - preferred) < Math.abs(best.difficulty - preferred);
    if (score > bestScore || (score === bestScore && closer)) {
      best = option;
      bestScore = score;
    }
  }
  return best;
}

function placeholders(profile: QuizProfile) {
  const app = profile.apps[0];
  const timeBack = profile.timeBack[0];
  return {
    app: app ? APP_NAMES[app] : FALLBACK_APP_NAME,
    timeBackStep: timeBack ? TIME_BACK_STEPS[timeBack] : FALLBACK_TIME_BACK_STEP,
  };
}

/** Deterministic: the same answers always produce the same 30 days. */
export function buildPlan(profile: QuizProfile, slots: DaySlot[] = planSlots): PlanDay[] {
  const vars = placeholders(profile);
  return slots.slice(0, PLAN_DAYS).map((slot) => {
    const task = pickTask(slot, profile);
    return {
      day: slot.day,
      taskId: task.id,
      title: fillTemplate(task.title, vars),
      detail: fillTemplate(task.detail, vars),
      ...(task.minutes ? { minutes: task.minutes } : {}),
    };
  });
}
