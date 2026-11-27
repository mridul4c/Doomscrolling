import type { SqlDb } from '../db';

/** In-memory SQLite for tests, through Node's built-in `node:sqlite`. Same SQL as the app runs. */
export function createTestDb(): SqlDb {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(':memory:');
  let depth = 0;
  return {
    exec: (sql) => db.exec(sql),
    run: (sql, params = []) => void db.prepare(sql).run(...params),
    all: <T>(sql: string, params: (string | number | null)[] = []) =>
      db.prepare(sql).all(...params) as T[],
    first: <T>(sql: string, params: (string | number | null)[] = []) =>
      (db.prepare(sql).get(...params) as T | undefined) ?? null,
    transaction: (task) => {
      if (depth > 0) return task();
      depth++;
      db.exec('BEGIN');
      try {
        task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      } finally {
        depth--;
      }
    },
  };
}
