/*
 * Checks a built APK against the release rules. No imports on purpose: scripts/check-release-apk.mjs
 * runs this file directly with Node (type stripping), and Jest tests it too. Erasable TypeScript only.
 */

export type ApkInfo = {
  packageName: string | null;
  versionCode: string | null;
  versionName: string | null;
  minSdk: number | null;
  targetSdk: number | null;
  debuggable: boolean;
  permissions: string[];
};

export type Finding = { level: 'error' | 'warning'; message: string };

/** The Android application id. A test keeps this equal to `brand.androidPackage`. */
export const EXPECTED_PACKAGE = 'com.uppercrustlabs.quitscroll';

/** Google Play: new apps and updates must target Android 16 (API 36) from 31 August 2026. */
export const MIN_TARGET_SDK = 36;

/** What the app needs, so a build that lost one is caught. */
export const REQUIRED_PERMISSIONS: readonly string[] = [
  'android.permission.INTERNET',
  'android.permission.PACKAGE_USAGE_STATS',
  'android.permission.POST_NOTIFICATIONS',
  'com.android.vending.BILLING',
];

/** Never in a release: each one is a Play policy question or a promise we made in the policy. */
export const FORBIDDEN_PERMISSIONS: readonly RegExp[] = [
  /\.AD_ID$/,
  /ACCESS_ADSERVICES/,
  /SCHEDULE_EXACT_ALARM$/,
  /USE_EXACT_ALARM$/,
  /SYSTEM_ALERT_WINDOW$/,
  /QUERY_ALL_PACKAGES$/,
  /BIND_ACCESSIBILITY_SERVICE$/,
  /(READ|WRITE|MANAGE)_EXTERNAL_STORAGE$/,
  /FOREGROUND_SERVICE/,
  /ACCESS_(FINE|COARSE|BACKGROUND)_LOCATION$/,
  /(CAMERA|RECORD_AUDIO|READ_CONTACTS|READ_SMS|READ_PHONE_STATE)$/,
];

/** Permissions we expect: ours, plus the ones the libraries add (checked against the release manifest). */
export const ALLOWED_PERMISSIONS: readonly (string | RegExp)[] = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.PACKAGE_USAGE_STATS',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.RECEIVE_BOOT_COMPLETED',
  'android.permission.VIBRATE',
  'android.permission.WAKE_LOCK',
  'com.android.vending.BILLING',
  'com.google.android.c2dm.permission.RECEIVE',
  'com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE',
  /\.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION$/,
  // Launcher badge counts, added by the notifications library.
  'android.permission.READ_APP_BADGE',
  /\.launcher\.permission\.[A-Z_]+$/,
  /^com\.(sec\.android\.provider\.badge|sonyericsson\.home|sonymobile\.home|majeur\.launcher|anddoes\.launcher)\./,
  /^me\.everything\.badger\.permission\./,
];

const int = (text: string | undefined): number | null => {
  const value = text === undefined ? NaN : Number.parseInt(text, 10);
  return Number.isNaN(value) ? null : value;
};

/** Reads the text printed by `aapt dump badging <apk>`. */
export function parseBadging(output: string): ApkInfo {
  const info: ApkInfo = {
    packageName: null,
    versionCode: null,
    versionName: null,
    minSdk: null,
    targetSdk: null,
    debuggable: false,
    permissions: [],
  };
  for (const line of output.split('\n')) {
    const pkg = /^package: name='([^']*)' versionCode='([^']*)' versionName='([^']*)'/.exec(line);
    if (pkg) {
      info.packageName = pkg[1];
      info.versionCode = pkg[2];
      info.versionName = pkg[3];
      continue;
    }
    const min = /^sdkVersion:'(\d+)'/.exec(line);
    if (min) info.minSdk = int(min[1]);
    const target = /^targetSdkVersion:'(\d+)'/.exec(line);
    if (target) info.targetSdk = int(target[1]);
    if (/^application-debuggable/.test(line)) info.debuggable = true;
    const perm = /^uses-permission(?:-sdk-\d+)?: name='([^']+)'/.exec(line);
    if (perm && !info.permissions.includes(perm[1])) info.permissions.push(perm[1]);
  }
  return info;
}

const allowed = (permission: string): boolean =>
  ALLOWED_PERMISSIONS.some((rule) =>
    typeof rule === 'string' ? rule === permission : rule.test(permission),
  );

export function checkApk(
  info: ApkInfo,
  options: { expectedPackage: string; expectedVersionName?: string; minTargetSdk?: number },
): Finding[] {
  const findings: Finding[] = [];
  const error = (message: string) => findings.push({ level: 'error', message });
  const warning = (message: string) => findings.push({ level: 'warning', message });

  if (info.packageName !== options.expectedPackage) {
    error(`Package is "${info.packageName}", expected "${options.expectedPackage}".`);
  }
  if (options.expectedVersionName && info.versionName !== options.expectedVersionName) {
    error(`Version name is "${info.versionName}", expected "${options.expectedVersionName}".`);
  }
  if (!info.versionCode) error('The APK has no version code.');
  if (info.debuggable) error('The APK is debuggable. A release build must not be.');

  const minimum = options.minTargetSdk ?? MIN_TARGET_SDK;
  if (info.targetSdk === null) error('Could not read the target SDK.');
  else if (info.targetSdk < minimum) {
    error(`Targets API ${info.targetSdk}; Google Play needs ${minimum} or higher.`);
  }

  for (const permission of REQUIRED_PERMISSIONS) {
    if (!info.permissions.includes(permission)) error(`Missing permission ${permission}.`);
  }
  for (const permission of info.permissions) {
    if (FORBIDDEN_PERMISSIONS.some((rule) => rule.test(permission))) {
      error(`Forbidden permission ${permission}.`);
    } else if (!allowed(permission)) {
      warning(`Unexpected permission ${permission}: check it against the privacy policy.`);
    }
  }
  return findings;
}

/** Google Play: 64-bit native libraries must support 16 KB memory pages, so every LOAD segment aligns to at least this. */
export const MIN_SEGMENT_ALIGNMENT = 0x4000;

/** The smallest LOAD-segment alignment in the output of `llvm-readelf -lW <lib.so>`, or null if none. */
export function minLoadAlignment(readelfOutput: string): number | null {
  let smallest: number | null = null;
  for (const line of readelfOutput.split('\n')) {
    if (!/^\s*LOAD\s/.test(line)) continue;
    const last = line.trim().split(/\s+/).pop() ?? '';
    const value = /^0x[0-9a-fA-F]+$/.test(last) ? Number.parseInt(last, 16) : Number.NaN;
    if (!Number.isNaN(value) && (smallest === null || value < smallest)) smallest = value;
  }
  return smallest;
}
