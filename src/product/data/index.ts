import { migrate, openAppDatabase } from '@/core/storage';

import { appNow } from '../clock';
import { kv } from '../storage';
import { createAppData } from './appData';
import { migrations } from './schema';

/** The app's local data, opened once at startup (see `bootstrapData`). */
const db = openAppDatabase();
migrate(db, migrations);

export const appData = createAppData({ db, kv, now: appNow });
