import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import type { ConfigContext, ExpoConfig } from 'expo/config';

const root = path.join(__dirname, '../..');

function loadConfig(): ExpoConfig {
  let result!: ExpoConfig;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const factory = require('../../app.config').default as (ctx: ConfigContext) => ExpoConfig;
    const previous = process.env.GOOGLE_SERVICES_JSON;
    process.env.GOOGLE_SERVICES_JSON = path.join(os.tmpdir(), 'definitely-not-here.json');
    try {
      result = factory({
        config: {} as ExpoConfig,
        projectRoot: '.',
        staticConfigPath: null,
        packageJsonPath: null,
      });
    } finally {
      if (previous === undefined) delete process.env.GOOGLE_SERVICES_JSON;
      else process.env.GOOGLE_SERVICES_JSON = previous;
    }
  });
  return result;
}

// The privacy policy and Play Data safety answers rely on these settings.
describe('privacy-relevant build configuration', () => {
  const firebase = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'), 'utf8'))[
    'react-native'
  ] as Record<string, unknown>;

  it('starts Firebase analytics and crash reporting switched off, until the user choice is applied', () => {
    expect(firebase.analytics_auto_collection_enabled).toBe(false);
    expect(firebase.crashlytics_auto_collection_enabled).toBe(false);
  });

  it('collects no advertising ID, no Android ID, and no ad personalisation', () => {
    expect(firebase.google_analytics_adid_collection_enabled).toBe(false);
    expect(firebase.google_analytics_ssaid_collection_enabled).toBe(false);
    expect(firebase.analytics_default_allow_ad_storage).toBe(false);
    expect(firebase.analytics_default_allow_ad_user_data).toBe(false);
    expect(firebase.analytics_default_allow_ad_personalization_signals).toBe(false);
  });

  it('removes the advertising-ID permissions from the manifest', () => {
    expect(loadConfig().android?.blockedPermissions).toEqual(
      expect.arrayContaining([
        'com.google.android.gms.permission.AD_ID',
        'android.permission.ACCESS_ADSERVICES_AD_ID',
        'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
      ]),
    );
  });

  it('keeps cloud backup off, so on-device data stays on the device', () => {
    expect(loadConfig().android?.allowBackup).toBe(false);
  });
});
