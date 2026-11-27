import { createMemoryKv } from './kv';
import { createSqliteKv } from './sqliteKv';

describe.each([
  ['memory', () => createMemoryKv()],
  ['sqlite (mocked native store)', () => createSqliteKv()],
])('key-value store: %s', (_name, make) => {
  it('stores, reads and removes keys', () => {
    const kv = make();
    kv.set('a', '1');
    expect(kv.get('a')).toBe('1');
    kv.remove('a');
    expect(kv.get('a')).toBeNull();
  });

  it('clear removes everything', () => {
    const kv = make();
    kv.set('a', '1');
    kv.set('b', '2');
    kv.clear();
    expect(kv.get('a')).toBeNull();
    expect(kv.get('b')).toBeNull();
  });
});
