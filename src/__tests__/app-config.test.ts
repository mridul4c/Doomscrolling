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
});
