import { createMemoryKv, type KeyValueStore } from './kv';
import type { SqlDb } from './db';

/**
 * A key-value store that never throws. If the real one fails (disk full, corrupt file), it reports
 * the error once and carries on in memory for this session, so the app keeps running.
 */
export function createResilientKv(
  primary: KeyValueStore,
  onError: (error: unknown) => void,
): KeyValueStore {
  const fallback = createMemoryKv();
  let failed = false;
  const run = <T>(op: (store: KeyValueStore) => T): T => {
    if (!failed) {
      try {
        return op(primary);
      } catch (error) {
        failed = true;
        onError(error);
      }
    }
    return op(fallback);
  };
  return {
    get: (key) => run((s) => s.get(key)),
    set: (key, value) => run((s) => s.set(key, value)),
    remove: (key) => run((s) => s.remove(key)),
    clear: () => run((s) => s.clear()),
  };
}

export type DatabaseStatus = 'ok' | 'recovered' | 'memory';

/**
 * Opens and migrates the database without ever crashing the app at startup. If that fails it
 * deletes the unusable file and starts fresh (`recovered`); if that fails too, it uses an
 * in-memory database for this session (`memory`). Every failure is reported.
 */
export function openDatabaseResilient(deps: {
  name: string;
  open: (name: string) => SqlDb;
  destroy: (name: string) => void;
  migrate: (db: SqlDb) => void;
  onError: (error: unknown) => void;
}): { db: SqlDb; status: DatabaseStatus } {
  const { name, open, destroy, migrate, onError } = deps;
  try {
    const db = open(name);
    migrate(db);
    return { db, status: 'ok' };
  } catch (first) {
    onError(first);
  }
  try {
    destroy(name);
    const db = open(name);
    migrate(db);
    return { db, status: 'recovered' };
  } catch (second) {
    onError(second);
  }
  const db = open(':memory:');
  migrate(db);
  return { db, status: 'memory' };
}
