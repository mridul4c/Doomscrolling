import fs from 'node:fs';
import path from 'node:path';

import { APP_PACKAGES } from './usage';

// Comments may mention what we deliberately do not use, so test the XML without them.
const manifest = fs
  .readFileSync(
    path.join(__dirname, '../../../modules/usage-stats/android/src/main/AndroidManifest.xml'),
    'utf8',
  )
  .replace(/<!--[\s\S]*?-->/g, '');

describe('usage-stats Android manifest', () => {
  it('declares exactly the packages the app tracks, so Android lets us see them', () => {
    const declared = [...manifest.matchAll(/<package android:name="([^"]+)"/g)]
      .map((m) => m[1])
      .sort();
    const tracked = Object.values(APP_PACKAGES).flat().sort();
    expect(declared).toEqual(tracked);
  });

  it('asks for the usage permission, and nothing the Play policy would flag', () => {
    expect(manifest).toContain('android.permission.PACKAGE_USAGE_STATS');
    expect(manifest).not.toContain('QUERY_ALL_PACKAGES');
    expect(manifest).not.toContain('BIND_ACCESSIBILITY_SERVICE');
    expect(manifest).not.toContain('SYSTEM_ALERT_WINDOW');
    expect(manifest).not.toContain('FOREGROUND_SERVICE');
  });

  it('can find the home screen app, to leave it out of the daily total', () => {
    expect(manifest).toContain('android.intent.category.HOME');
  });

  it('has no Accessibility Service or overlay code in the module', () => {
    const source = fs
      .readdirSync(
        path.join(
          __dirname,
          '../../../modules/usage-stats/android/src/main/java/expo/modules/usagestats',
        ),
      )
      .map((f) =>
        fs.readFileSync(
          path.join(
            __dirname,
            '../../../modules/usage-stats/android/src/main/java/expo/modules/usagestats',
            f,
          ),
          'utf8',
        ),
      )
      .join('\n');
    expect(source).not.toMatch(
      /AccessibilityService|TYPE_APPLICATION_OVERLAY|SYSTEM_ALERT_WINDOW|WindowManager/,
    );
  });
});
