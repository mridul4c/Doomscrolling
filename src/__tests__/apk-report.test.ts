import {
  ALLOWED_PERMISSIONS,
  checkApk,
  EXPECTED_PACKAGE,
  FORBIDDEN_PERMISSIONS,
  MIN_SEGMENT_ALIGNMENT,
  MIN_TARGET_SDK,
  minLoadAlignment,
  parseBadging,
  REQUIRED_PERMISSIONS,
} from '../../scripts/apk-report';

import { brand } from '@/product/config/brand';

const badging = (
  over: { target?: number; debuggable?: boolean; extra?: string[]; omit?: string[] } = {},
) =>
  [
    "package: name='com.uppercrustlabs.quitscroll' versionCode='7' versionName='1.0.0' compileSdkVersion='36'",
    "sdkVersion:'24'",
    `targetSdkVersion:'${over.target ?? 36}'`,
    ...[
      ...REQUIRED_PERMISSIONS,
      'android.permission.VIBRATE',
      'android.permission.ACCESS_NETWORK_STATE',
      ...(over.extra ?? []),
    ]
      .filter((p) => !over.omit?.includes(p))
      .map((p) => `uses-permission: name='${p}'`),
    ...(over.debuggable ? ['application-debuggable'] : []),
    "application-label:'QuitScroll'",
  ].join('\n');

const options = { expectedPackage: EXPECTED_PACKAGE, expectedVersionName: '1.0.0' };
const errors = (text: string) =>
  checkApk(parseBadging(text), options)
    .filter((f) => f.level === 'error')
    .map((f) => f.message);

describe('parseBadging', () => {
  it('reads the package, versions, sdk levels and permissions', () => {
    const info = parseBadging(badging());
    expect(info).toMatchObject({
      packageName: 'com.uppercrustlabs.quitscroll',
      versionCode: '7',
      versionName: '1.0.0',
      minSdk: 24,
      targetSdk: 36,
      debuggable: false,
    });
    expect(info.permissions).toEqual(expect.arrayContaining(REQUIRED_PERMISSIONS as string[]));
  });

  it('reads sdk-specific permission lines once, and notices a debuggable build', () => {
    const info = parseBadging(
      [
        "package: name='a' versionCode='1' versionName='1'",
        "uses-permission: name='android.permission.INTERNET'",
        "uses-permission-sdk-23: name='android.permission.INTERNET'",
        "uses-permission-sdk-23: name='android.permission.VIBRATE'",
        'application-debuggable',
      ].join('\n'),
    );
    expect(info.permissions).toEqual(['android.permission.INTERNET', 'android.permission.VIBRATE']);
    expect(info.debuggable).toBe(true);
  });

  it('copes with empty output', () => {
    expect(parseBadging('')).toMatchObject({ packageName: null, targetSdk: null, permissions: [] });
  });
});

describe('checkApk', () => {
  it('passes a good release build with no findings at all', () => {
    expect(checkApk(parseBadging(badging()), options)).toEqual([]);
  });

  it('expects the package id the app and the Play listing use', () => {
    expect(EXPECTED_PACKAGE).toBe(brand.androidPackage);
    expect(errors(badging().replace('com.uppercrustlabs.quitscroll', 'com.example.other'))).toEqual(
      ['Package is "com.example.other", expected "com.uppercrustlabs.quitscroll".'],
    );
  });

  it('checks the version name when asked', () => {
    expect(errors(badging().replace("versionName='1.0.0'", "versionName='0.9.0'"))).toEqual([
      'Version name is "0.9.0", expected "1.0.0".',
    ]);
    expect(
      checkApk(parseBadging(badging().replace("versionName='1.0.0'", "versionName='0.9.0'")), {
        expectedPackage: EXPECTED_PACKAGE,
      }),
    ).toEqual([]);
  });

  it('rejects a debuggable build', () => {
    expect(errors(badging({ debuggable: true }))).toEqual([
      'The APK is debuggable. A release build must not be.',
    ]);
  });

  it('rejects a target SDK below what Google Play needs', () => {
    expect(MIN_TARGET_SDK).toBeGreaterThanOrEqual(36);
    expect(errors(badging({ target: 35 }))).toEqual([
      `Targets API 35; Google Play needs ${MIN_TARGET_SDK} or higher.`,
    ]);
    expect(errors(badging({ target: 37 }))).toEqual([]);
  });

  it('rejects a build that lost a permission the app needs', () => {
    expect(errors(badging({ omit: ['com.android.vending.BILLING'] }))).toEqual([
      'Missing permission com.android.vending.BILLING.',
    ]);
  });

  it.each([
    'com.google.android.gms.permission.AD_ID',
    'android.permission.ACCESS_ADSERVICES_AD_ID',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.USE_EXACT_ALARM',
    'android.permission.SYSTEM_ALERT_WINDOW',
    'android.permission.QUERY_ALL_PACKAGES',
    'android.permission.BIND_ACCESSIBILITY_SERVICE',
    'android.permission.READ_EXTERNAL_STORAGE',
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_DATA_SYNC',
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.CAMERA',
  ])('rejects the forbidden permission %s', (permission) => {
    expect(errors(badging({ extra: [permission] }))).toEqual([
      `Forbidden permission ${permission}.`,
    ]);
  });

  it('warns about a permission nobody has approved, without failing the build', () => {
    const findings = checkApk(
      parseBadging(badging({ extra: ['android.permission.NFC'] })),
      options,
    );
    expect(findings).toEqual([
      {
        level: 'warning',
        message: expect.stringContaining('Unexpected permission android.permission.NFC'),
      },
    ]);
  });

  it('accepts the library permissions seen in the real release manifest', () => {
    const library = [
      'android.permission.RECEIVE_BOOT_COMPLETED',
      'android.permission.WAKE_LOCK',
      'android.permission.READ_APP_BADGE',
      'com.google.android.c2dm.permission.RECEIVE',
      'com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE',
      'com.uppercrustlabs.quitscroll.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION',
      'com.sec.android.provider.badge.permission.READ',
      'com.sonyericsson.home.permission.BROADCAST_BADGE',
      'com.huawei.android.launcher.permission.CHANGE_BADGE',
      'com.oppo.launcher.permission.READ_SETTINGS',
      'me.everything.badger.permission.BADGE_COUNT_READ',
    ];
    expect(checkApk(parseBadging(badging({ extra: library })), options)).toEqual([]);
  });

  it('never allows a permission that is also forbidden', () => {
    const allowedText = ALLOWED_PERMISSIONS.filter(
      (rule): rule is string => typeof rule === 'string',
    );
    for (const permission of allowedText) {
      expect(FORBIDDEN_PERMISSIONS.some((rule) => rule.test(permission))).toBe(false);
    }
  });
});

describe('minLoadAlignment (16 KB native libraries)', () => {
  const header =
    '  Type           Offset   VirtAddr           PhysAddr           FileSiz  MemSiz   Flg Align';
  const good = [
    header,
    '  LOAD           0x000000 0x0000000000000000 0x0000000000000000 0x1a2b30 0x1a2b30 R   0x4000',
    '  LOAD           0x1a3000 0x00000000001a7000 0x00000000001a7000 0x2c4e0a 0x2c4e0a R E 0x4000',
    '  GNU_RELRO      0x4be000 0x00000000004c5000 0x00000000004c5000 0x0000d8 0x000b00 R   0x1',
  ].join('\n');

  it('reads the smallest LOAD alignment', () => {
    expect(minLoadAlignment(good)).toBe(0x4000);
    expect(minLoadAlignment(good)!).toBeGreaterThanOrEqual(MIN_SEGMENT_ALIGNMENT);
  });

  it('notices a library still aligned to 4 KB', () => {
    const old = good.replace('R E 0x4000', 'R E 0x1000');
    expect(minLoadAlignment(old)).toBe(0x1000);
    expect(minLoadAlignment(old)!).toBeLessThan(MIN_SEGMENT_ALIGNMENT);
  });

  it('ignores non-LOAD lines (GNU_RELRO is 0x1) and empty output', () => {
    expect(minLoadAlignment(header)).toBeNull();
    expect(minLoadAlignment('')).toBeNull();
  });
});
