import { migrate, type Migration } from './db';
import { createTestDb } from './testing/nodeSqlite';

const m1: Migration = {
  version: 1,
  statements: ['CREATE TABLE a (id INTEGER PRIMARY KEY, v TEXT)'],
};
const m2: Migration = { version: 2, statements: ['ALTER TABLE a ADD COLUMN w TEXT'] };

const version = (db: ReturnType<typeof createTestDb>) =>
  db.first<{ user_version: number }>('PRAGMA user_version')?.user_version;

describe('migrate', () => {
  it('applies all migrations to a new database and records the version', () => {
    const db = createTestDb();
    migrate(db, [m1, m2]);
    expect(version(db)).toBe(2);
    db.run('INSERT INTO a (v, w) VALUES (?, ?)', ['x', 'y']);
    expect(db.all('SELECT v, w FROM a')).toEqual([{ v: 'x', w: 'y' }]);
  });

  it('only runs what is pending, and keeps existing data', () => {
    const db = createTestDb();
    migrate(db, [m1]);
    db.run('INSERT INTO a (v) VALUES (?)', ['keep']);
    migrate(db, [m1, m2]);
    expect(version(db)).toBe(2);
    expect(db.all('SELECT v FROM a')).toEqual([{ v: 'keep' }]);
    migrate(db, [m1, m2]); // running again is a no-op
    expect(version(db)).toBe(2);
  });

  it('rolls a failing migration back completely', () => {
    const db = createTestDb();
    migrate(db, [m1]);
    const broken: Migration = {
      version: 2,
      statements: ['ALTER TABLE a ADD COLUMN ok TEXT', 'THIS IS NOT SQL'],
    };
    expect(() => migrate(db, [m1, broken])).toThrow();
    expect(version(db)).toBe(1);
    expect(() => db.run('INSERT INTO a (v, ok) VALUES (?, ?)', ['x', 'y'])).toThrow();
  });

  it('rejects gaps in the numbering', () => {
    expect(() => migrate(createTestDb(), [m1, { ...m2, version: 3 }])).toThrow(/numbered/);
  });
});
