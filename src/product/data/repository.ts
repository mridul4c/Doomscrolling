import type { SqlDb } from '@/core/storage';
import type { LocalDate } from '@/core/time';

import type { UsageRow } from '../domain/progress';

export type CompletionRow = { planDay: number; completedOn: LocalDate };
export type UrgeRow = { localDate: LocalDate; resisted: boolean; durationS: number };

/** Marks a plan day done. Safe to call twice: the first completion wins. */
export function insertCompletion(db: SqlDb, planDay: number, date: LocalDate, at: number): void {
  db.run(
    'INSERT OR IGNORE INTO task_completions (plan_day, completed_on, completed_at) VALUES (?, ?, ?)',
    [planDay, date, at],
  );
}

export function listCompletions(db: SqlDb): CompletionRow[] {
  return db
    .all<{ plan_day: number; completed_on: string }>(
      'SELECT plan_day, completed_on FROM task_completions ORDER BY plan_day',
    )
    .map((r) => ({ planDay: r.plan_day, completedOn: r.completed_on }));
}

export function insertUrge(
  db: SqlDb,
  urge: { date: LocalDate; at: number; resisted: boolean; durationS: number },
): void {
  db.run('INSERT INTO urges (local_date, at, resisted, duration_s) VALUES (?, ?, ?, ?)', [
    urge.date,
    urge.at,
    urge.resisted ? 1 : 0,
    Math.max(0, Math.round(urge.durationS)),
  ]);
}

export function listUrges(db: SqlDb): UrgeRow[] {
  return db
    .all<{ local_date: string; resisted: number; duration_s: number }>(
      'SELECT local_date, resisted, duration_s FROM urges ORDER BY id',
    )
    .map((r) => ({ localDate: r.local_date, resisted: r.resisted === 1, durationS: r.duration_s }));
}

/** Inserts or replaces one usage row (a re-saved check-in replaces the earlier one). */
export function upsertUsage(db: SqlDb, row: UsageRow): void {
  db.run(
    `INSERT INTO usage_daily (local_date, package, ms, source) VALUES (?, ?, ?, ?)
     ON CONFLICT (local_date, package, source) DO UPDATE SET ms = excluded.ms`,
    [row.localDate, row.packageName, Math.max(0, Math.round(row.ms)), row.source],
  );
}

/** The per-day totals (package ''). */
export function listUsageTotals(db: SqlDb): UsageRow[] {
  return db
    .all<{ local_date: string; package: string; ms: number; source: string }>(
      `SELECT local_date, package, ms, source FROM usage_daily WHERE package = '' ORDER BY local_date`,
    )
    .map((r) => ({
      localDate: r.local_date,
      packageName: r.package,
      ms: r.ms,
      source: r.source === 'tracked' ? 'tracked' : 'manual',
    }));
}

/** Per-app rows (tracked usage for the apps the user picked). */
export function listAppUsage(db: SqlDb): UsageRow[] {
  return db
    .all<{ local_date: string; package: string; ms: number; source: string }>(
      `SELECT local_date, package, ms, source FROM usage_daily WHERE package <> '' ORDER BY local_date, package`,
    )
    .map((r) => ({
      localDate: r.local_date,
      packageName: r.package,
      ms: r.ms,
      source: r.source === 'tracked' ? 'tracked' : 'manual',
    }));
}

/** Saves many usage rows at once (one transaction). */
export function upsertUsageRows(db: SqlDb, rows: readonly UsageRow[]): void {
  db.transaction(() => {
    for (const row of rows) upsertUsage(db, row);
  });
}

/** Deletes everything the app stores in the database ("delete all data"). */
export function clearAll(db: SqlDb): void {
  db.transaction(() => {
    db.run('DELETE FROM task_completions');
    db.run('DELETE FROM urges');
    db.run('DELETE FROM usage_daily');
  });
}
