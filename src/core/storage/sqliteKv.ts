import Storage from 'expo-sqlite/kv-store';

import type { KeyValueStore } from './kv';

/** Local-only, backed by expo-sqlite's key-value store (synchronous API). */
export function createSqliteKv(): KeyValueStore {
  return {
    get: (key) => Storage.getItemSync(key),
    set: (key, value) => Storage.setItemSync(key, value),
    remove: (key) => void Storage.removeItemSync(key),
    clear: () => void Storage.clearSync(),
  };
}
