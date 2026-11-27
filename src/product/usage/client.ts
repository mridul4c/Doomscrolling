import type { LocalDate } from '@/core/time';
import { UsageStats, type DayUsage as NativeDayUsage } from '@modules/usage-stats';

import { dayBoundaries, type UsageDay } from '../domain/usage';

/** What the app needs from the phone's screen-time data. Android only; a fake in tests. */
export type UsageClient = {
  /** False on iOS, on web, and in builds without the native module. */
  isAvailable: boolean;
  hasAccess: () => boolean;
  openAccessSettings: () => void;
  /** Foreground time for consecutive local dates, and per-package time for `packages`. */
  readDays: (dates: readonly LocalDate[], packages: readonly string[]) => Promise<UsageDay[]>;
};

type NativeLike = {
  hasAccess(): boolean;
  openAccessSettings(): void;
  getDailyUsage(dayBoundaries: number[], packages: string[]): Promise<NativeDayUsage[]>;
};

export function createUsageClient(native: NativeLike | null): UsageClient {
  if (!native) {
    return {
      isAvailable: false,
      hasAccess: () => false,
      openAccessSettings: () => {},
      readDays: async () => [],
    };
  }
  return {
    isAvailable: true,
    hasAccess: () => native.hasAccess(),
    openAccessSettings: () => native.openAccessSettings(),
    readDays: async (dates, packages) => {
      if (dates.length === 0) return [];
      const results = await native.getDailyUsage(dayBoundaries(dates), [...packages]);
      // Results line up with the dates we asked for, one per day.
      return dates.map((date, i) => ({
        date,
        totalMs: results[i]?.totalMs ?? 0,
        perPackageMs: results[i]?.perPackageMs ?? {},
      }));
    },
  };
}

export const usageClient = createUsageClient(UsageStats);
