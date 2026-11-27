import { createTestDb } from './testing/nodeSqlite';
import { createMemoryKv, type KeyValueStore } from './kv';
import { createResilientKv, openDatabaseResilient } from './resilient';

describe('createResilientKv', () => {
  it('behaves like the real store while it works', () => {
    const errors: unknown[] = [];
    const kv = createResilientKv(createMemoryKv(), (e) => errors.push(e));
    kv.set('a', '1');
    expect(kv.get('a')).toBe('1');
    kv.remove('a');
    expect(kv.get('a')).toBeNull();
    expect(errors).toEqual([]);
  });

  it('reports one failure, then keeps working in memory', () => {
    const broken: KeyValueStore = {
      get: () => {
        throw new Error('disk full');
      },
      set: () => {
        throw new Error('disk full');
      },
      remove: () => {
        throw new Error('disk full');
      },
      clear: () => {
        throw new Error('disk full');
      },
    };
    const errors: unknown[] = [];
    const kv = createResilientKv(broken, (e) => errors.push(e));
    expect(kv.get('a')).toBeNull(); // failed once, answered from memory
    kv.set('a', '1');
    expect(kv.get('a')).toBe('1');
    kv.clear();
    expect(kv.get('a')).toBeNull();
    expect(errors).toHaveLength(1);
  });
});

describe('openDatabaseResilient', () => {
  const migrate = (db: ReturnType<typeof createTestDb>) =>
    db.exec('CREATE TABLE IF NOT EXISTS t (x)');

  it('opens normally', () => {
    const errors: unknown[] = [];
    const result = openDatabaseResilient({
      name: 'a.db',
      open: () => createTestDb(),
      destroy: jest.fn(),
      migrate,
      onError: (e) => errors.push(e),
    });
    expect(result.status).toBe('ok');
    expect(errors).toEqual([]);
  });

  it('deletes an unusable file and starts fresh', () => {
    const errors: unknown[] = [];
    const destroy = jest.fn();
    let opens = 0;
    const result = openDatabaseResilient({
      name: 'a.db',
      open: () => {
        opens += 1;
        if (opens === 1) throw new Error('file is not a database');
        return createTestDb();
      },
      destroy,
      migrate,
      onError: (e) => errors.push(e),
    });
    expect(result.status).toBe('recovered');
    expect(destroy).toHaveBeenCalledWith('a.db');
    expect(errors).toHaveLength(1);
  });

  it('also recovers when a migration fails on the first try', () => {
    let migrations = 0;
    const result = openDatabaseResilient({
      name: 'a.db',
      open: () => createTestDb(),
      destroy: jest.fn(),
      migrate: (db) => {
        migrations += 1;
        if (migrations === 1) throw new Error('bad migration');
        migrate(db);
      },
      onError: jest.fn(),
    });
    expect(result.status).toBe('recovered');
  });

  it('falls back to memory when the file cannot be used at all', () => {
    const errors: unknown[] = [];
    const opened: string[] = [];
    const result = openDatabaseResilient({
      name: 'a.db',
      open: (name) => {
        opened.push(name);
        if (name !== ':memory:') throw new Error('no space');
        return createTestDb();
      },
      destroy: jest.fn(),
      migrate,
      onError: (e) => errors.push(e),
    });
    expect(result.status).toBe('memory');
    expect(opened).toEqual(['a.db', 'a.db', ':memory:']);
    expect(errors).toHaveLength(2);
  });
});
