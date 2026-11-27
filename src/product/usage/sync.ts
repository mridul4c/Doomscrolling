import { addDays, diffDays, toLocalDate, type LocalDate } from '@/core/time';

import type { AppId } from '../config/ids';
import type { AppData } from '../data/appData';
import { packagesForApps, usageRowsFromDays } from '../domain/usage';
import type { UsageClient } from './client';

/** Android keeps only about a week of detail, so reading further back finds nothing. */
export const HISTORY_DAYS = 7;

export function datesBetween(from: LocalDate, to: LocalDate): LocalDate[] {
  const count = diffDays(from, to);
  return count < 0 ? [] : Array.from({ length: count + 1 }, (_, i) => addDays(from, i));
}

/**
 * Copies screen time from the phone into the local database: the day total and the apps the user
 * picked. `today` re-reads only today (cheap, run every minute); `range` re-reads every plan day
 * Android still remembers. Returns false if access was lost.
 */
export async function syncUsage(
  deps: { client: UsageClient; data: AppData; apps: readonly AppId[]; now?: () => Date },
  scope: 'today' | 'range',
): Promise<boolean> {
  const { client, data, apps, now = () => new Date() } = deps;
  const plan = data.store.get().plan;
  if (!plan || !client.isAvailable) return true;
  if (!client.hasAccess()) return false;

  const today = toLocalDate(now());
  const earliest = addDays(today, -(HISTORY_DAYS - 1));
  const from = scope === 'today' ? today : plan.startDate > earliest ? plan.startDate : earliest;

  try {
    const days = await client.readDays(datesBetween(from, today), packagesForApps(apps));
    data.saveTrackedUsage(usageRowsFromDays(days));
    return true;
  } catch {
    return false; // access revoked mid-read, or the system service was unavailable
  }
}
