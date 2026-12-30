import type { KeyValueStore } from '@/core/storage';

import { PLAN_DAYS } from '../config/calc';
import type { PlanState } from '../domain/planState';

const PLAN_KEY = 'plan:v1';
const HANDLED_KEY = 'milestones:handled';
const WELCOMED_KEY = 'welcome:seen';

export function loadPlanState(kv: KeyValueStore): PlanState | null {
  const raw = kv.get(PLAN_KEY);
  if (!raw) return null;
  try {
    const plan = JSON.parse(raw) as Partial<PlanState>;
    const valid =
      plan.version === 1 &&
      typeof plan.startDate === 'string' &&
      typeof plan.baselineHours === 'number' &&
      typeof plan.dayThirtyHours === 'number' &&
      Array.isArray(plan.days) &&
      plan.days.length === PLAN_DAYS;
    return valid ? (plan as PlanState) : null;
  } catch {
    return null; // a corrupt blob must never crash the app
  }
}

export function savePlanState(kv: KeyValueStore, plan: PlanState): void {
  kv.set(PLAN_KEY, JSON.stringify(plan));
}

export function loadHandledMilestones(kv: KeyValueStore): number[] {
  try {
    const parsed: unknown = JSON.parse(kv.get(HANDLED_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export function saveHandledMilestones(kv: KeyValueStore, handled: number[]): void {
  kv.set(HANDLED_KEY, JSON.stringify(handled));
}

export function clearPlanStorage(kv: KeyValueStore): void {
  kv.remove(PLAN_KEY);
  kv.remove(HANDLED_KEY);
}

/** The screen after the first purchase has been seen. Survives "Reset plan". */
export function loadWelcomed(kv: KeyValueStore): boolean {
  return kv.get(WELCOMED_KEY) === '1';
}

export function saveWelcomed(kv: KeyValueStore): void {
  kv.set(WELCOMED_KEY, '1');
}
