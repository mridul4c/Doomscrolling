import { createStore, type Store } from '@/core/state/store';
import type { KeyValueStore, SqlDb } from '@/core/storage';
import { toLocalDate, type LocalDate } from '@/core/time';

import type { Answers } from '@/core/onboarding';
import { parseQuizProfile } from '../domain/answers';
import { createPlanState, type PlanState } from '../domain/planState';
import type { UsageRow } from '../domain/progress';
import {
  clearPlanStorage,
  loadHandledMilestones,
  loadPlanState,
  loadWelcomed,
  saveHandledMilestones,
  savePlanState,
  saveWelcomed,
} from './planStore';
import {
  clearAll,
  insertCompletion,
  insertUrge,
  listAppUsage,
  listCompletions,
  listUrges,
  listUsageTotals,
  upsertUsage,
  upsertUsageRows,
  type CompletionRow,
  type UrgeRow,
} from './repository';

export type AppSnapshot = {
  plan: PlanState | null;
  completions: CompletionRow[];
  urges: UrgeRow[];
  /** Per-day totals (package '') from check-ins and from the phone. */
  usage: UsageRow[];
  /** Per-app rows from the phone, for the apps the user picked. */
  appUsage: UsageRow[];
  handledMilestones: number[];
  /** The user has been through the welcome screen that follows the first purchase. */
  welcomed: boolean;
};

export type AppData = {
  store: Store<AppSnapshot>;
  /** Starts the 30 days (today is day 1) the first time the app opens after onboarding. */
  ensurePlan: (answers: Answers) => PlanState;
  completeTask: (planDay: number) => void;
  logUrge: (urge: { resisted: boolean; durationS: number }) => void;
  saveCheckin: (date: LocalDate, hours: number) => void;
  /** Rows read from the phone (day totals and per-app); replaces earlier tracked rows. */
  saveTrackedUsage: (rows: readonly UsageRow[]) => void;
  markMilestoneHandled: (milestone: number) => void;
  markWelcomed: () => void;
  /** "Reset plan": clears the plan and its history but keeps the quiz answers. */
  resetPlan: () => void;
  /** "Delete all data": the database and every stored key, so the app starts from scratch. */
  deleteAll: () => void;
};

/** All of the app's local data behind one small, synchronous API. */
export function createAppData(deps: { db: SqlDb; kv: KeyValueStore; now?: () => Date }): AppData {
  const { db, kv, now = () => new Date() } = deps;

  const read = (): AppSnapshot => ({
    plan: loadPlanState(kv),
    completions: listCompletions(db),
    urges: listUrges(db),
    usage: listUsageTotals(db),
    appUsage: listAppUsage(db),
    handledMilestones: loadHandledMilestones(kv),
    welcomed: loadWelcomed(kv),
  });
  const store = createStore<AppSnapshot>(read());
  const refresh = () => store.set(read());
  const today = () => toLocalDate(now());

  return {
    store,

    ensurePlan: (answers) => {
      const existing = store.get().plan;
      if (existing) return existing;
      const plan = createPlanState(parseQuizProfile(answers), today());
      savePlanState(kv, plan);
      refresh();
      return plan;
    },

    completeTask: (planDay) => {
      insertCompletion(db, planDay, today(), now().getTime());
      refresh();
    },

    logUrge: ({ resisted, durationS }) => {
      insertUrge(db, { date: today(), at: now().getTime(), resisted, durationS });
      refresh();
    },

    saveCheckin: (date, hours) => {
      upsertUsage(db, {
        localDate: date,
        packageName: '',
        ms: Math.max(0, hours) * 3_600_000,
        source: 'manual',
      });
      refresh();
    },

    saveTrackedUsage: (rows) => {
      if (rows.length === 0) return;
      upsertUsageRows(db, rows);
      refresh();
    },

    markMilestoneHandled: (milestone) => {
      const handled = new Set(store.get().handledMilestones);
      handled.add(milestone);
      saveHandledMilestones(kv, [...handled]);
      refresh();
    },

    markWelcomed: () => {
      saveWelcomed(kv);
      refresh();
    },

    resetPlan: () => {
      clearAll(db);
      clearPlanStorage(kv);
      refresh();
    },

    deleteAll: () => {
      clearAll(db);
      kv.clear();
      refresh();
    },
  };
}
