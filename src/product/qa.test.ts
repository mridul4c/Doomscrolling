import { devToolsEnabled, isQaBuild } from './qa';

describe('QA build flags', () => {
  it('are off in an ordinary build, and developer tools follow __DEV__ (on under Jest)', () => {
    expect(isQaBuild).toBe(false);
    expect(devToolsEnabled).toBe(true);
  });

  it('turn on from the runtime variant, and developer tools stay off in a release build', () => {
    const original = (globalThis as { __DEV__?: boolean }).__DEV__;
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    try {
      const load = (variant: string) => {
        let loaded!: typeof import('./qa');
        jest.isolateModules(() => {
          jest.doMock('@/core/config', () => ({
            getRuntimeConfig: () => ({ appVariant: variant }),
          }));
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          loaded = require('./qa') as typeof import('./qa');
        });
        return loaded;
      };
      expect(load('production')).toEqual({ isQaBuild: false, devToolsEnabled: false });
      expect(load('preview')).toEqual({ isQaBuild: false, devToolsEnabled: false });
      expect(load('qa')).toEqual({ isQaBuild: true, devToolsEnabled: true });
    } finally {
      (globalThis as { __DEV__?: boolean }).__DEV__ = original;
      jest.dontMock('@/core/config');
    }
  });
});
