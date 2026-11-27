import './events';

import {
  createAnalytics,
  createConsoleProvider,
  createFirebaseAnalyticsProvider,
  createFirebaseCrashReporter,
  initAnalytics,
  type AnalyticsProvider,
  type CrashReporter,
} from '@/core/analytics';
import { getRuntimeConfig } from '@/core/config';

import { flushStorageErrors } from '../storageErrors';
import { analyticsConsent } from './consent';

/** Picks providers for this build. Firebase is only used when the build has google-services.json. */
export function bootstrapAnalytics(): void {
  const { firebaseEnabled } = getRuntimeConfig();
  const providers: AnalyticsProvider[] = [];
  const crashReporters: CrashReporter[] = [];

  if (__DEV__) providers.push(createConsoleProvider());
  if (firebaseEnabled) {
    providers.push(createFirebaseAnalyticsProvider());
    crashReporters.push(createFirebaseCrashReporter());
  }
  initAnalytics(createAnalytics(providers, crashReporters));
  // Providers start switched off (firebase.json): nothing is collected until the choice is applied.
  analyticsConsent.apply();
  flushStorageErrors();
}
