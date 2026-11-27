#!/usr/bin/env node
// Checks a built APK against the release rules (package, version, target SDK, permissions,
// not debuggable, 16 KB native-library alignment).
//   node scripts/check-release-apk.mjs path/to/app.apk [--version 1.0.0]
// Needs the Android SDK build-tools (aapt, zipalign) via ANDROID_HOME. Use an APK from the
// `preview` EAS profile: it is built like production. Google Play bundles (.aab) cannot be read here.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  checkApk,
  EXPECTED_PACKAGE,
  MIN_SEGMENT_ALIGNMENT,
  MIN_TARGET_SDK,
  minLoadAlignment,
  parseBadging,
} from './apk-report.ts';

const args = process.argv.slice(2);
const apk = args.find((arg) => arg.endsWith('.apk'));
const versionIndex = args.indexOf('--version');
const expectedVersionName = versionIndex >= 0 ? args[versionIndex + 1] : undefined;
if (!apk) {
  console.error('Usage: node scripts/check-release-apk.mjs <file.apk> [--version 1.0.0]');
  process.exit(2);
}

const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
const tools =
  sdk && fs.existsSync(path.join(sdk, 'build-tools')) ? path.join(sdk, 'build-tools') : null;
const latestTool = (name) => {
  if (!tools) return null;
  const versions = fs
    .readdirSync(tools)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  for (const version of versions.reverse()) {
    const candidate = path.join(tools, version, name);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
};

const aapt = latestTool('aapt');
if (!aapt) {
  console.error('Could not find aapt. Set ANDROID_HOME to an Android SDK with build-tools.');
  process.exit(2);
}

const info = parseBadging(
  execFileSync(aapt, ['dump', 'badging', apk], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }),
);
const findings = checkApk(info, { expectedPackage: EXPECTED_PACKAGE, expectedVersionName });

// 16 KB page sizes: required of native libraries for apps targeting Android 15+.
const zipalign = latestTool('zipalign');
if (!zipalign) {
  findings.push({ level: 'warning', message: 'zipalign not found: 16 KB alignment not checked.' });
} else {
  try {
    execFileSync(zipalign, ['-c', '-P', '16', '-v', '4', apk], { stdio: 'pipe' });
  } catch (error) {
    findings.push({
      level: 'error',
      message: `Native libraries are not 16 KB aligned (zipalign -c -P 16 failed): ${String(
        error.stdout ?? error.message,
      )
        .split('\n')
        .filter((l) => /FAIL|BAD|bad/i.test(l))
        .slice(0, 3)
        .join(' | ')}`,
    });
  }
}

// The libraries themselves: every LOAD segment of the 64-bit ones must be aligned to 16 KB.
const readelf = (() => {
  const ndk = sdk && path.join(sdk, 'ndk');
  if (!ndk || !fs.existsSync(ndk)) return null;
  for (const version of fs.readdirSync(ndk).sort().reverse()) {
    const prebuilt = path.join(ndk, version, 'toolchains', 'llvm', 'prebuilt');
    if (!fs.existsSync(prebuilt)) continue;
    for (const host of fs.readdirSync(prebuilt)) {
      const candidate = path.join(prebuilt, host, 'bin', 'llvm-readelf');
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
})();
if (!readelf) {
  findings.push({
    level: 'warning',
    message: 'llvm-readelf (Android NDK) not found: library segment alignment not checked.',
  });
} else {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apk-libs-'));
  try {
    execFileSync('unzip', ['-q', '-o', apk, 'lib/arm64-v8a/*', 'lib/x86_64/*', '-d', dir], {
      stdio: 'pipe',
    });
  } catch {
    // unzip exits non-zero when a pattern matches nothing (for example no x86_64): fine.
  }
  const libs = ['arm64-v8a', 'x86_64'].flatMap((abi) => {
    const abiDir = path.join(dir, 'lib', abi);
    return fs.existsSync(abiDir)
      ? fs
          .readdirSync(abiDir)
          .filter((f) => f.endsWith('.so'))
          .map((f) => path.join(abiDir, f))
      : [];
  });
  for (const lib of libs) {
    const alignment = minLoadAlignment(execFileSync(readelf, ['-lW', lib], { encoding: 'utf8' }));
    if (alignment !== null && alignment < MIN_SEGMENT_ALIGNMENT) {
      findings.push({
        level: 'error',
        message: `${path.relative(dir, lib)} is aligned to 0x${alignment.toString(16)}, not 16 KB (0x4000).`,
      });
    }
  }
  console.log(`${libs.length} 64-bit native libraries checked for 16 KB alignment`);
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(
  `${info.packageName} ${info.versionName} (code ${info.versionCode}), minSdk ${info.minSdk}, targetSdk ${info.targetSdk} (Play needs ${MIN_TARGET_SDK}+)`,
);
console.log(`${info.permissions.length} permissions`);
for (const finding of findings)
  console.log(`${finding.level === 'error' ? 'ERROR  ' : 'warning'} ${finding.message}`);
const errors = findings.filter((f) => f.level === 'error').length;
console.log(errors === 0 ? 'OK: release checks passed.' : `FAILED: ${errors} problem(s).`);
process.exit(errors === 0 ? 0 : 1);
