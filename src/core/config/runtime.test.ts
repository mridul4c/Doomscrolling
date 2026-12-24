import { parseRuntimeConfig } from './runtime';

describe('parseRuntimeConfig', () => {
  it('defaults to development with Firebase off', () => {
    expect(parseRuntimeConfig(undefined)).toEqual({
      appVariant: 'development',
      firebaseEnabled: false,
      revenueCatApiKey: null,
    });
  });

  it('reads variant, firebase flag and the RevenueCat key', () => {
    expect(
      parseRuntimeConfig({
        appVariant: 'production',
        firebaseEnabled: true,
        revenueCatApiKey: 'goog_abc',
      }),
    ).toEqual({ appVariant: 'production', firebaseEnabled: true, revenueCatApiKey: 'goog_abc' });
  });

  it('knows the qa test build', () => {
    expect(parseRuntimeConfig({ appVariant: 'qa' }).appVariant).toBe('qa');
    expect(parseRuntimeConfig({ appVariant: 'preview' }).appVariant).toBe('preview');
  });

  it('ignores unknown values and empty keys', () => {
    expect(
      parseRuntimeConfig({ appVariant: 'staging', firebaseEnabled: 'yes', revenueCatApiKey: '' }),
    ).toEqual({ appVariant: 'development', firebaseEnabled: false, revenueCatApiKey: null });
    expect(parseRuntimeConfig({ revenueCatApiKey: 42 }).revenueCatApiKey).toBeNull();
  });
});
