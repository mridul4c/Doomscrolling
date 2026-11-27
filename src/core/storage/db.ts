export type SqlValue = string | number | null;

/** The synchronous SQLite surface the app uses. expo-sqlite in the app, node:sqlite in tests. */
export type SqlDb = {
  exec: (sql: string) => void;
  run: (sql: string, params?: SqlValue[]) => void;
  all: <T>(sql: string, params?: SqlValue[]) => T[];
  first: <T>(sql: string, params?: SqlValue[]) => T | null;
  transaction: (task: () => void) => void;
};

export type Migration = {
  /** Strictly increasing, starting at 1. */
  version: number;
  statements: string[];
};

/** Applies pending migrations in order, each in a transaction, tracked with PRAGMA user_version. */
export function migrate(db: SqlDb, migrations: Migration[]): void {
  const current = db.first<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0;
  const ordered = [...migrations].sort((a, b) => a.version - b.version);
  ordered.forEach((m, i) => {
    if (m.version !== i + 1) throw new Error(`Migrations must be numbered 1..n (got ${m.version})`);
  });
  for (const migration of ordered) {
    if (migration.version <= current) continue;
    db.transaction(() => {
      for (const statement of migration.statements) db.exec(statement);
      db.exec(`PRAGMA user_version = ${migration.version}`);
    });
  }
}
