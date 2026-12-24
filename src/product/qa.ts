import { getRuntimeConfig } from '@/core/config';

/**
 * The QA build (EAS profile `qa`): a standalone test app with a simulated store (sample plans,
 * instant "purchases") and the developer tools, for trying every screen without Google Play.
 * It is never submitted to Google Play, and a production build can never be a QA build.
 */
export const isQaBuild = getRuntimeConfig().appVariant === 'qa';

/** The fake store, day-jumping clock and developer tools: development builds and the QA build. */
export const devToolsEnabled = __DEV__ || isQaBuild;
