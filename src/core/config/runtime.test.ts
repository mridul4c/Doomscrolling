import { parseRuntimeConfig } from './runtime';

describe('parseRuntimeConfig', () => {
  it('defaults to development with Firebase off', () => {
    expect(parseRuntimeConfig(undefined)).toEqual({
      appVariant: 'development',
      firebaseEnabled: false,
    });
  });

  it('reads variant and firebase flag', () => {
    expect(parseRuntimeConfig({ appVariant: 'production', firebaseEnabled: true })).toEqual({
      appVariant: 'production',
      firebaseEnabled: true,
    });
  });

  it('ignores unknown values', () => {
    expect(parseRuntimeConfig({ appVariant: 'staging', firebaseEnabled: 'yes' })).toEqual({
      appVariant: 'development',
      firebaseEnabled: false,
    });
  });
});
