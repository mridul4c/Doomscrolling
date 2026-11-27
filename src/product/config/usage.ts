import type { AppId } from './ids';

/**
 * Android package names for the quiz apps we can track individually. "Games" and "something
 * else" have no fixed package, so they only count toward the day total.
 *
 * Keep in sync with <queries> in modules/usage-stats/android/src/main/AndroidManifest.xml (a test
 * checks it): Android only lets us see packages declared there, and we deliberately do not ask
 * for the broad QUERY_ALL_PACKAGES permission.
 */
export const APP_PACKAGES: Partial<Record<AppId, readonly string[]>> = {
  instagram: ['com.instagram.android'],
  youtube: ['com.google.android.youtube'],
  tiktok_reels: ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill'],
  x: ['com.twitter.android'],
  reddit: ['com.reddit.frontpage'],
};

/** "Check my real number": the average of the last 7 full days. */
export const BASELINE_DAYS = 7;
/** A day counts toward the average only if the phone was used at least this long. */
export const MIN_VALID_DAY_MS = 10 * 60 * 1000;
/** Fewer valid days than this and we say there is not enough history yet. */
export const MIN_BASELINE_DAYS = 2;

/** While the app is open, today's number is refreshed this often. */
export const TODAY_REFRESH_MS = 60_000;
