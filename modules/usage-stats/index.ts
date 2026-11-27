import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/** Foreground time for one local day. `perPackageMs` only lists the packages asked for and used. */
export type DayUsage = {
  dayStartMs: number;
  totalMs: number;
  perPackageMs: Record<string, number>;
};

type NativeUsageStats = {
  hasAccess(): boolean;
  openAccessSettings(): void;
  getInstalledPackages(packages: string[]): Promise<string[]>;
  getDailyUsage(dayBoundaries: number[], packages: string[]): Promise<DayUsage[]>;
};

const native: NativeUsageStats | null =
  Platform.OS === 'android' ? requireOptionalNativeModule<NativeUsageStats>('UsageStats') : null;

/**
 * Android screen time (UsageStatsManager). `null` on iOS, on web, and in builds that do not
 * include the native module; callers treat that as "not supported" and fall back to check-ins.
 */
export const UsageStats: NativeUsageStats | null = native;
