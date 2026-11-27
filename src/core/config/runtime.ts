import Constants from 'expo-constants';

export type AppVariant = 'development' | 'preview' | 'production';

export type RuntimeConfig = {
  appVariant: AppVariant;
  /** True only when the build was made with a google-services.json (see app.config.ts). */
  firebaseEnabled: boolean;
};

export function parseRuntimeConfig(extra: Record<string, unknown> | undefined): RuntimeConfig {
  const variant = extra?.appVariant;
  return {
    appVariant: variant === 'preview' || variant === 'production' ? variant : 'development',
    firebaseEnabled: extra?.firebaseEnabled === true,
  };
}

export function getRuntimeConfig(): RuntimeConfig {
  return parseRuntimeConfig(Constants.expoConfig?.extra);
}
