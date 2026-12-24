import fs from 'node:fs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

// Must equal `colors.bg` in src/core/theme/tokens.ts (checked by src/__tests__/app-config.test.ts). The Expo
// config loader cannot import TS from src/, so the value is repeated here.
const BRAND_BG = '#0A0E1A';
// Must equal `colors.accent` (same test). Tints the notification icon.
const BRAND_ACCENT = '#35F0B5';

// Set after running `npx eas-cli@latest init` (see README). Left empty until then.
const EAS_PROJECT_ID = '';

const APP_VARIANT = process.env.APP_VARIANT ?? 'development';

// Local dev: ./google-services.json (git-ignored). EAS: a file-type env var named
// GOOGLE_SERVICES_JSON, which EAS resolves to a path at build time.
const GOOGLE_SERVICES_FILE = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
const firebaseEnabled = fs.existsSync(GOOGLE_SERVICES_FILE);

// RevenueCat public SDK keys, supplied per build profile (EAS environment variables).
// The Test Store key is honoured ONLY in development builds: RevenueCat deliberately crashes any
// release build (including Play internal testing) that is configured with it.
// The QA build never talks to a store: it uses the simulated one.
const revenueCatApiKey =
  APP_VARIANT === 'qa'
    ? null
    : (APP_VARIANT === 'development' ? process.env.REVENUECAT_TEST_STORE_KEY : undefined) ||
      process.env.REVENUECAT_ANDROID_API_KEY ||
      null;

/**
 * A production build without these would ship an app that can never unlock (no store key) or that
 * has no crash reporting (no Firebase file). Fail the build loudly instead of finding out in Play.
 */
function assertProductionReady(): void {
  if (APP_VARIANT !== 'production') return;
  const missing: string[] = [];
  if (!revenueCatApiKey)
    missing.push('REVENUECAT_ANDROID_API_KEY (the RevenueCat Google Play key)');
  if (!firebaseEnabled) missing.push('GOOGLE_SERVICES_JSON (the google-services.json file)');
  if (missing.length > 0) {
    throw new Error(
      `Production build is missing: ${missing.join(' and ')}. ` +
        'Add them to the EAS "production" environment (see RELEASE_CHECKLIST.md, section 2).',
    );
  }
}

export default ({ config }: ConfigContext): ExpoConfig => {
  assertProductionReady();
  return buildConfig(config);
};

const buildConfig = (config: ConfigContext['config']): ExpoConfig => ({
  ...config,
  name: 'QuitScroll',
  slug: 'quitscroll',
  scheme: 'quitscroll',
  version: '1.0.0',
  orientation: 'portrait',
  platforms: ['android', 'ios'],
  userInterfaceStyle: 'dark',
  backgroundColor: BRAND_BG,
  icon: './assets/images/icon.png',
  android: {
    package: 'com.uppercrustlabs.quitscroll',
    // Keeps the "data stays on this device" statement true (no Google Drive auto-backup).
    allowBackup: false,
    // Predictive back would bypass the paywall's exit-offer back handling.
    predictiveBackGestureEnabled: false,
    adaptiveIcon: {
      backgroundColor: BRAND_BG,
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    // v1 never draws over other apps or touches shared storage.
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      // Reminders use inexact delivery; exact alarms are a restricted permission on Google Play.
      'android.permission.SCHEDULE_EXACT_ALARM',
      'android.permission.USE_EXACT_ALARM',
      // No ads: the advertising ID is neither used nor declared (see firebase.json).
      'com.google.android.gms.permission.AD_ID',
      'android.permission.ACCESS_ADSERVICES_AD_ID',
      'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
    ],
    ...(firebaseEnabled ? { googleServicesFile: GOOGLE_SERVICES_FILE } : {}),
  },
  plugins: [
    'expo-router',
    [
      'expo-notifications',
      // A white glyph on transparent: Android draws notification icons as a single colour.
      { icon: './assets/images/notification-icon.png', color: BRAND_ACCENT },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: BRAND_BG,
        image: './assets/images/splash-icon.png',
        imageWidth: 160,
      },
    ],
    'expo-sqlite',
    ...(firebaseEnabled
      ? [
          '@react-native-firebase/app',
          '@react-native-firebase/analytics',
          '@react-native-firebase/crashlytics',
        ]
      : []),
  ],
  experiments: { typedRoutes: true },
  extra: {
    appVariant: APP_VARIANT,
    firebaseEnabled,
    revenueCatApiKey,
    ...(EAS_PROJECT_ID ? { eas: { projectId: EAS_PROJECT_ID } } : {}),
  },
});
