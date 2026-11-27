import { addDays, toLocalDate } from '@/core/time';
import type { MeasureResult } from '@/core/onboarding';

import { BASELINE_DAYS } from '../config/usage';
import { usageCopy } from '../config/usageCopy';
import { baselineFromDays } from '../domain/usage';
import type { UsageAccess } from './access';
import type { UsageClient } from './client';
import { datesBetween } from './sync';

/**
 * "Check my real number" in the quiz: asks for Usage access if needed, then averages the last 7
 * full days. Never throws; a note explains anything that stops it.
 */
export function createMeasureScreenTime(deps: {
  access: UsageAccess;
  client: UsageClient;
  now?: () => Date;
}): () => Promise<MeasureResult> {
  const { access, client, now = () => new Date() } = deps;
  return async () => {
    if (!(await access.request('onboarding'))) {
      return { value: null, note: usageCopy.measure.denied };
    }
    try {
      const today = toLocalDate(now());
      const dates = datesBetween(addDays(today, -BASELINE_DAYS), addDays(today, -1));
      const hours = baselineFromDays(await client.readDays(dates, []));
      return hours === null
        ? { value: null, note: usageCopy.measure.notEnoughData }
        : { value: hours, note: usageCopy.measure.done };
    } catch {
      return { value: null, note: usageCopy.measure.failed };
    }
  };
}
