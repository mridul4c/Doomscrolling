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
  const firebaseFile = path.join(
    fs.mkdtempSync(path.join(os.tmpdir(), 'gs-all-')),
    'google-services.json',
  );
  fs.writeFileSync(firebaseFile, '{}');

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

  describe('production builds', () => {
    const present = (() => {
      const file = path.join(
        fs.mkdtempSync(path.join(os.tmpdir(), 'gs-prod-')),
        'google-services.json',
      );
      fs.writeFileSync(file, '{}');
      return file;
    })();
    const complete = {
      APP_VARIANT: 'production',
      REVENUECAT_ANDROID_API_KEY: 'goog_abc',
      GOOGLE_SERVICES_JSON: present,
    };

    it('build when the store key and the Firebase file are both there', () => {
      const config = loadConfig(complete);
      expect(config.extra?.appVariant).toBe('production');
      expect(config.extra?.revenueCatApiKey).toBe('goog_abc');
      expect(config.extra?.firebaseEnabled).toBe(true);
    });

    it('fail loudly without the RevenueCat key', () => {
      expect(() =>
        loadConfig({
          ...complete,
          REVENUECAT_ANDROID_API_KEY: undefined,
          REVENUECAT_TEST_STORE_KEY: 'test_x',
        }),
      ).toThrow(/REVENUECAT_ANDROID_API_KEY/);
    });

    it('fail loudly without the Firebase file', () => {
      expect(() => loadConfig({ ...complete, GOOGLE_SERVICES_JSON: none })).toThrow(
        /GOOGLE_SERVICES_JSON/,
      );
    });

    it('say where to fix it', () => {
      expect(() =>
        loadConfig({
          ...complete,
          REVENUECAT_ANDROID_API_KEY: undefined,
          GOOGLE_SERVICES_JSON: none,
        }),
      ).toThrow(/EAS "production" environment.*RELEASE_CHECKLIST/s);
    });

    it('are not required for development or preview builds', () => {
      for (const APP_VARIANT of ['development', 'preview']) {
        expect(() =>
          loadConfig({
            APP_VARIANT,
            GOOGLE_SERVICES_JSON: none,
            REVENUECAT_ANDROID_API_KEY: undefined,
          }),
        ).not.toThrow();
      }
    });

    it('never read the RevenueCat Test Store key', () => {
      const config = loadConfig({ ...complete, REVENUECAT_TEST_STORE_KEY: 'test_x' });
      expect(config.extra?.revenueCatApiKey).toBe('goog_abc');
    });
  });

  describe('QA build', () => {
    it('ignores every store key, so it can only use the simulated store', () => {
      const config = loadConfig({
        APP_VARIANT: 'qa',
        GOOGLE_SERVICES_JSON: none,
        REVENUECAT_ANDROID_API_KEY: 'goog_abc',
        REVENUECAT_TEST_STORE_KEY: 'test_xyz',
      });
      expect(config.extra?.appVariant).toBe('qa');
      expect(config.extra?.revenueCatApiKey).toBeNull();
    });

    it('is a standalone APK profile that is never submitted to Play', () => {
      const eas = JSON.parse(fs.readFileSync(path.join(__dirname, '../../eas.json'), 'utf8'));
      expect(eas.build.qa).toMatchObject({
        distribution: 'internal',
        env: { APP_VARIANT: 'qa' },
        android: { buildType: 'apk' },
      });
      expect(eas.build.qa.developmentClient).toBeUndefined();
      expect(Object.keys(eas.submit)).toEqual(['production']);
    });

    it('can never be combined with a production profile', () => {
      const eas = JSON.parse(fs.readFileSync(path.join(__dirname, '../../eas.json'), 'utf8'));
      for (const [name, profile] of Object.entries<{ env?: { APP_VARIANT?: string } }>(eas.build)) {
        if (name === 'production') expect(profile.env?.APP_VARIANT).toBe('production');
        else expect(profile.env?.APP_VARIANT).not.toBe('production');
      }
    });
  });

  it('is version 1.0.0, the same as package.json, with the version code left to EAS', () => {
    const config = loadConfig({ GOOGLE_SERVICES_JSON: none });
    expect(config.version).toBe(
      JSON.parse(fs.readFileSync(path.join(__dirname, '../../package.json'), 'utf8')).version,
    );
    expect(config.android?.versionCode).toBeUndefined();
  });

  it('has an EAS profile set up for Play: app bundle, auto-incrementing remote version, draft internal release', () => {
    const eas = JSON.parse(fs.readFileSync(path.join(__dirname, '../../eas.json'), 'utf8'));
    expect(eas.cli.appVersionSource).toBe('remote');
    expect(eas.build.production).toMatchObject({
      autoIncrement: true,
      environment: 'production',
      android: { buildType: 'app-bundle' },
    });
    expect(eas.build.production.env.APP_VARIANT).toBe('production');
    expect(eas.build.preview.android.buildType).toBe('apk');
    expect(eas.build.preview.env.APP_VARIANT).toBe('preview');
    expect(eas.submit.production.android).toMatchObject({
      track: 'internal',
      releaseStatus: 'draft',
    });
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
        const config = loadConfig({
          ...base,
          GOOGLE_SERVICES_JSON: firebaseFile, // a production build also needs this
          APP_VARIANT,
          REVENUECAT_ANDROID_API_KEY: 'goog_abc',
        });
        expect(config.extra?.revenueCatApiKey).toBe('goog_abc');
      }
    });

    it('uses the Test Store key only in development builds', () => {
      const env = {
        ...base,
        GOOGLE_SERVICES_JSON: firebaseFile,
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
      expect(loadConfig({ ...env, APP_VARIANT: 'preview' }).extra?.revenueCatApiKey).toBeNull();
      // and a production build with no real key does not build at all
      expect(() =>
        loadConfig({ ...env, GOOGLE_SERVICES_JSON: firebaseFile, APP_VARIANT: 'production' }),
      ).toThrow(/REVENUECAT_ANDROID_API_KEY/);
    });
  });
});
