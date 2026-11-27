import { track } from '@/core/analytics';

import { kv } from '../storage';
import { createUsageAccess } from './access';
import { usageClient } from './client';
import { createMeasureScreenTime } from './measure';

/** The app's screen-time access, wired to the real phone (or "unsupported" off Android). */
export const usageAccess = createUsageAccess({ client: usageClient, kv, track });

export const measureScreenTime = usageClient.isAvailable
  ? createMeasureScreenTime({ access: usageAccess, client: usageClient })
  : undefined;

export { usageClient };
