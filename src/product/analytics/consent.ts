import { getLocales } from 'expo-localization';

import { createAnalyticsConsent, setAnalyticsEnabled } from '@/core/analytics';

import { ANALYTICS_OPT_IN_REGIONS } from '../config/privacy';
import { kv } from '../storage';

/** An unknown region counts as needing opt-in: collecting less is the safe mistake. */
export function analyticsDefaultFor(regionCode: string | null | undefined): boolean {
  return !!regionCode && !ANALYTICS_OPT_IN_REGIONS.includes(regionCode.toUpperCase());
}

function deviceRegion(): string | null {
  try {
    return getLocales()[0]?.regionCode ?? null;
  } catch {
    return null;
  }
}

/** The user's analytics choice, applied to the providers at startup (`bootstrapAnalytics`). */
export const analyticsConsent = createAnalyticsConsent({
  kv,
  defaultEnabled: () => analyticsDefaultFor(deviceRegion()),
  setCollection: setAnalyticsEnabled,
});
