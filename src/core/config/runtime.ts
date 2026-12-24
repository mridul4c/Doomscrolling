import Constants from 'expo-constants';

/** `qa` is a standalone test build with a simulated store (never submitted to Google Play). */
export type AppVariant = 'development' | 'preview' | 'production' | 'qa';

export type RuntimeConfig = {
  appVariant: AppVariant;
  /** True only when the build was made with a google-services.json (see app.config.ts). */
  firebaseEnabled: boolean;
  /** RevenueCat public SDK key for this build, or null (dev builds then use a fake store). */
  revenueCatApiKey: string | null;
};

export function parseRuntimeConfig(extra: Record<string, unknown> | undefined): RuntimeConfig {
  const variant = extra?.appVariant;
  return {
    appVariant:
      variant === 'preview' || variant === 'production' || variant === 'qa'
        ? variant
        : 'development',
    firebaseEnabled: extra?.firebaseEnabled === true,
    revenueCatApiKey:
      typeof extra?.revenueCatApiKey === 'string' && extra.revenueCatApiKey.length > 0
        ? extra.revenueCatApiKey
        : null,
  };
}

export function getRuntimeConfig(): RuntimeConfig {
  return parseRuntimeConfig(Constants.expoConfig?.extra);
}
