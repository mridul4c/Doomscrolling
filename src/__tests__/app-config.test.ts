import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import type { ConfigContext, ExpoConfig } from 'expo/config';

import { colors } from '@/core/theme';

function loadConfig(env: Record<string, string | undefined>): ExpoConfig {
  const previous = { ...process.env };
  Object.assign(process.env, env);
  for (const [key, value] of Object.entries(env)) if (value === undefined) delete process.env[key];
  try {
    let result!: ExpoConfig;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const factory = require('../../app.config').default as (ctx: ConfigContext) => ExpoConfig;
      result = factory({
        config: {} as ExpoConfig,
        projectRoot: '.',
        staticConfigPath: null,
        packageJsonPath: null,
      });
    });
    return result;
  } finally {
    process.env = previous;
  }
}

describe('app.config', () => {
  const none = path.join(os.tmpdir(), 'definitely-not-here.json');

  it('uses the agreed package id and keeps the brand background in sync with the theme', () => {
    const config = loadConfig({ GOOGLE_SERVICES_JSON: none });
    expect(config.android?.package).toBe('com.uppercrustlabs.quitscroll');
    expect(config.backgroundColor).toBe(colors.bg);
    expect(config.android?.adaptiveIcon?.backgroundColor).toBe(colors.bg);
  });

  it('keeps v1 privacy and policy settings', () => {
    const config = loadConfig({ GOOGLE_SERVICES_JSON: none });
    expect(config.android?.allowBackup).toBe(false);
    expect(config.android?.predictiveBackGestureEnabled).toBe(false);
    expect(config.android?.blockedPermissions).toContain('android.permission.SYSTEM_ALERT_WINDOW');
    expect(config.userInterfaceStyle).toBe('dark');
  });

  it('sets up local notifications with a brand-tinted icon and no exact-alarm permission', () => {
    const config = loadConfig({ GOOGLE_SERVICES_JSON: none });
    const plugin = (config.plugins ?? []).find(
      (p) => Array.isArray(p) && p[0] === 'expo-notifications',
    ) as [string, { icon: string; color: string }] | undefined;
    expect(plugin?.[1].color).toBe(colors.accent);
    expect(fs.existsSync(path.join(__dirname, '../..', plugin![1].icon))).toBe(true);
    expect(config.android?.blockedPermissions).toEqual(
      expect.arrayContaining([
        'android.permission.SCHEDULE_EXACT_ALARM',
        'android.permission.USE_EXACT_ALARM',
      ]),
    );
  });

  it('leaves Firebase out when google-services.json is missing', () => {
    const config = loadConfig({ GOOGLE_SERVICES_JSON: none });
    expect(config.extra?.firebaseEnabled).toBe(false);
    expect(JSON.stringify(config.plugins)).not.toContain('react-native-firebase');
    expect(config.android?.googleServicesFile).toBeUndefined();
  });

  it('wires Firebase in when the file exists', () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gs-')), 'google-services.json');
    fs.writeFileSync(file, '{}');
    const config = loadConfig({ GOOGLE_SERVICES_JSON: file });
    expect(config.extra?.firebaseEnabled).toBe(true);
    expect(config.android?.googleServicesFile).toBe(file);
    expect(JSON.stringify(config.plugins)).toContain('@react-native-firebase/crashlytics');
  });

  describe('RevenueCat keys', () => {
    const base = {
      GOOGLE_SERVICES_JSON: none,
      REVENUECAT_ANDROID_API_KEY: undefined,
      REVENUECAT_TEST_STORE_KEY: undefined,
    };

    it('has no key unless one is supplied', () => {
      expect(loadConfig(base).extra?.revenueCatApiKey).toBeNull();
    });

    it('uses the Google Play key in every build profile', () => {
      for (const APP_VARIANT of ['development', 'preview', 'production']) {
        const config = loadConfig({ ...base, APP_VARIANT, REVENUECAT_ANDROID_API_KEY: 'goog_abc' });
        expect(config.extra?.revenueCatApiKey).toBe('goog_abc');
      }
    });

    it('uses the Test Store key only in development builds', () => {
      const env = {
        ...base,
        REVENUECAT_ANDROID_API_KEY: 'goog_abc',
        REVENUECAT_TEST_STORE_KEY: 'test_xyz',
      };
      expect(loadConfig({ ...env, APP_VARIANT: 'development' }).extra?.revenueCatApiKey).toBe(
        'test_xyz',
      );
      // RevenueCat crashes release builds (Play internal testing included) that carry a Test Store key.
      expect(loadConfig({ ...env, APP_VARIANT: 'preview' }).extra?.revenueCatApiKey).toBe(
        'goog_abc',
      );
      expect(loadConfig({ ...env, APP_VARIANT: 'production' }).extra?.revenueCatApiKey).toBe(
        'goog_abc',
      );
    });

    it('never ships a Test Store key when it is the only key outside development', () => {
      const env = { ...base, REVENUECAT_TEST_STORE_KEY: 'test_xyz' };
      expect(loadConfig({ ...env, APP_VARIANT: 'production' }).extra?.revenueCatApiKey).toBeNull();
    });
  });
});
