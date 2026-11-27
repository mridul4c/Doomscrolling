/* eslint-disable @typescript-eslint/no-require-imports -- lazy require is intentional (see below) */
import type { AnalyticsProvider, CrashReporter } from '../types';

/*
 * Firebase is required lazily so builds and tests without `google-services.json` never touch
 * the native module. Call these only when runtime config says `firebaseEnabled`.
 */

export function createFirebaseAnalyticsProvider(): AnalyticsProvider {
  const fb =
    require('@react-native-firebase/analytics') as typeof import('@react-native-firebase/analytics');
  const analytics = fb.getAnalytics();
  return {
    name: 'firebase',
    logEvent: (name, params) => void fb.logEvent(analytics, name, params),
    setUserProperty: (name, value) => void fb.setUserProperty(analytics, name, value),
    setCollectionEnabled: (enabled) => void fb.setAnalyticsCollectionEnabled(analytics, enabled),
    reset: () => void fb.resetAnalyticsData(analytics),
  };
}

export function createFirebaseCrashReporter(): CrashReporter {
  const fb =
    require('@react-native-firebase/crashlytics') as typeof import('@react-native-firebase/crashlytics');
  const crashlytics = fb.getCrashlytics();
  return {
    name: 'crashlytics',
    recordError: (error, context) => {
      if (context) fb.log(crashlytics, context);
      fb.recordError(crashlytics, error instanceof Error ? error : new Error(String(error)));
    },
    log: (message) => fb.log(crashlytics, message),
    setCollectionEnabled: (enabled) =>
      void fb.setCrashlyticsCollectionEnabled(crashlytics, enabled),
  };
}
