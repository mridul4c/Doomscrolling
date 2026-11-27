import { deleteAppDatabase, migrate, openAppDatabase, openDatabaseResilient } from '@/core/storage';

import { appNow } from '../clock';
import { kv } from '../storage';
import { reportStorageError } from '../storageErrors';
import { createAppData } from './appData';
import { migrations } from './schema';

/**
 * The app's local data, opened once at startup. A database that cannot be opened is replaced
 * (and the failure reported) rather than crashing the app on every launch.
 */
const { db } = openDatabaseResilient({
  name: 'quitscroll.db',
  open: openAppDatabase,
  destroy: deleteAppDatabase,
  migrate: (database) => migrate(database, migrations),
  onError: (error) => reportStorageError(error, 'storage.db'),
});

export const appData = createAppData({ db, kv, now: appNow });
