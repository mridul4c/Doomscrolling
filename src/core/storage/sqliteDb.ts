import { openDatabaseSync } from 'expo-sqlite';

import type { SqlDb } from './db';

/** Local-only database file in the app's private storage. */
export function openAppDatabase(name = 'quitscroll.db'): SqlDb {
  const db = openDatabaseSync(name);
  return {
    exec: (sql) => db.execSync(sql),
    run: (sql, params = []) => void db.runSync(sql, params),
    all: <T>(sql: string, params: (string | number | null)[] = []) => db.getAllSync<T>(sql, params),
    first: <T>(sql: string, params: (string | number | null)[] = []) =>
      db.getFirstSync<T>(sql, params) ?? null,
    transaction: (task) => db.withTransactionSync(task),
  };
}
