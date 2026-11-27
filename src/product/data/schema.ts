import type { Migration } from '@/core/storage';

/** Local database schema. Add a new numbered migration for every change; never edit an old one. */
export const migrations: Migration[] = [
  {
    version: 1,
    statements: [
      // One row per completed plan day.
      `CREATE TABLE task_completions (
         plan_day     INTEGER PRIMARY KEY,
         completed_on TEXT    NOT NULL,
         completed_at INTEGER NOT NULL
       )`,
      // Every time the user pressed "I want to scroll".
      `CREATE TABLE urges (
         id         INTEGER PRIMARY KEY AUTOINCREMENT,
         local_date TEXT    NOT NULL,
         at         INTEGER NOT NULL,
         resisted   INTEGER NOT NULL,
         duration_s INTEGER NOT NULL
       )`,
      `CREATE INDEX urges_by_date ON urges (local_date)`,
      // Screen time per day. package '' is the day's total. Manual check-ins (source 'manual') and
      // phone-tracked usage (source 'tracked', M6) share this table.
      `CREATE TABLE usage_daily (
         local_date TEXT    NOT NULL,
         package    TEXT    NOT NULL,
         ms         INTEGER NOT NULL,
         source     TEXT    NOT NULL,
         PRIMARY KEY (local_date, package, source)
       )`,
    ],
  },
];
