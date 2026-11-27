import { migrate } from '@/core/storage';
import { createTestDb } from '@/core/storage/testing/nodeSqlite';

import { migrations } from './schema';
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
} from './repository';

const db = () => {
  const d = createTestDb();
  migrate(d, migrations);
  return d;
};

describe('schema', () => {
  it('creates all tables and is idempotent', () => {
    const d = createTestDb();
    migrate(d, migrations);
    migrate(d, migrations);
    const tables = d
      .all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .map((t) => t.name);
    expect(tables).toEqual(expect.arrayContaining(['task_completions', 'urges', 'usage_daily']));
  });
});

describe('task completions', () => {
  it('stores one row per plan day, and the first completion wins', () => {
    const d = db();
    insertCompletion(d, 3, '2026-11-29', 1000);
    insertCompletion(d, 3, '2026-11-30', 2000); // a second tap, or a retry
    insertCompletion(d, 1, '2026-11-27', 500);
    expect(listCompletions(d)).toEqual([
      { planDay: 1, completedOn: '2026-11-27' },
      { planDay: 3, completedOn: '2026-11-29' },
    ]);
  });
});

describe('urges', () => {
  it('logs resisted and unresisted urges in order', () => {
    const d = db();
    insertUrge(d, { date: '2026-11-27', at: 1, resisted: true, durationS: 60 });
    insertUrge(d, { date: '2026-11-27', at: 2, resisted: false, durationS: 12.4 });
    expect(listUrges(d)).toEqual([
      { localDate: '2026-11-27', resisted: true, durationS: 60 },
      { localDate: '2026-11-27', resisted: false, durationS: 12 },
    ]);
  });

  it('never stores a negative duration', () => {
    const d = db();
    insertUrge(d, { date: '2026-11-27', at: 1, resisted: false, durationS: -5 });
    expect(listUrges(d)[0].durationS).toBe(0);
  });
});

describe('usage', () => {
  const row = (
    localDate: string,
    ms: number,
    source: 'manual' | 'tracked' = 'manual',
    packageName = '',
  ) => ({
    localDate,
    packageName,
    ms,
    source,
  });

  it('re-saving a check-in replaces the earlier number', () => {
    const d = db();
    upsertUsage(d, row('2026-11-27', 4 * 3_600_000));
    upsertUsage(d, row('2026-11-27', 3.5 * 3_600_000));
    expect(listUsageTotals(d)).toEqual([row('2026-11-27', 3.5 * 3_600_000)]);
  });

  it('keeps manual and tracked totals for the same day side by side', () => {
    const d = db();
    upsertUsage(d, row('2026-11-27', 5 * 3_600_000, 'manual'));
    upsertUsage(d, row('2026-11-27', 4 * 3_600_000, 'tracked'));
    expect(listUsageTotals(d)).toHaveLength(2);
  });

  it('lists only day totals, not per-app rows', () => {
    const d = db();
    upsertUsage(d, row('2026-11-27', 1000, 'tracked', 'com.instagram.android'));
    upsertUsage(d, row('2026-11-27', 5000, 'tracked'));
    expect(listUsageTotals(d).map((r) => r.ms)).toEqual([5000]);
  });

  it('lists per-app rows separately', () => {
    const d = db();
    upsertUsage(d, row('2026-11-27', 1000, 'tracked', 'com.instagram.android'));
    upsertUsage(d, row('2026-11-27', 5000, 'tracked'));
    expect(listAppUsage(d)).toEqual([row('2026-11-27', 1000, 'tracked', 'com.instagram.android')]);
  });

  it('saves a batch in one go and replaces the tracked rows for a day', () => {
    const d = db();
    upsertUsageRows(d, [
      row('2026-11-27', 4000, 'tracked'),
      row('2026-11-27', 1000, 'tracked', 'p'),
    ]);
    upsertUsageRows(d, [row('2026-11-27', 4500, 'tracked'), row('2026-11-28', 2000, 'tracked')]);
    expect(listUsageTotals(d).map((r) => [r.localDate, r.ms])).toEqual([
      ['2026-11-27', 4500],
      ['2026-11-28', 2000],
    ]);
    expect(listAppUsage(d)).toHaveLength(1);
  });
});

describe('clearAll', () => {
  it('deletes everything the app stored', () => {
    const d = db();
    insertCompletion(d, 1, '2026-11-27', 1);
    insertUrge(d, { date: '2026-11-27', at: 1, resisted: true, durationS: 60 });
    upsertUsage(d, row0());
    clearAll(d);
    expect(listCompletions(d)).toEqual([]);
    expect(listUrges(d)).toEqual([]);
    expect(listUsageTotals(d)).toEqual([]);
  });
});

function row0() {
  return { localDate: '2026-11-27', packageName: '', ms: 1000, source: 'manual' as const };
}
