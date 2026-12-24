import Purchases from 'react-native-purchases';

import { createPurchasesStack } from './purchases';

describe('createPurchasesStack', () => {
  beforeEach(() => jest.clearAllMocks());

  it('uses RevenueCat when the build has a key, and exposes no dev unlock', () => {
    const stack = createPurchasesStack('goog_test_key');
    expect(Purchases.configure).toHaveBeenCalledWith({ apiKey: 'goog_test_key' });
    expect(stack.devControls).toBeNull();
    expect(stack.source.get().status).toBe('loading');
  });

  it('falls back to a fake store in dev builds with no key', async () => {
    const stack = createPurchasesStack(null);
    expect(Purchases.configure).not.toHaveBeenCalled();
    expect(stack.devControls).not.toBeNull();
    const { current } = await stack.client.getOfferings();
    expect(current?.plans.length).toBeGreaterThan(0);
  });

  it('a release build with no key never unlocks and never sells', async () => {
    const original = (globalThis as { __DEV__?: boolean }).__DEV__;
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    try {
      let stack!: ReturnType<typeof createPurchasesStack>;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        stack = (require('./purchases') as typeof import('./purchases')).createPurchasesStack(null);
      });
      expect(stack.devControls).toBeNull();
      expect(stack.source.get().status).toBe('unverified');
      await expect(stack.client.getOfferings()).rejects.toThrow();
      expect(await stack.client.purchase('x', 'y')).toMatchObject({ kind: 'failed' });
    } finally {
      (globalThis as { __DEV__?: boolean }).__DEV__ = original;
    }
  });

  it('the QA build gets the fake store even though it is a release build', async () => {
    const stack = createPurchasesStack(null, true);
    expect(Purchases.configure).not.toHaveBeenCalled();
    expect(stack.source.get().status).toBe('none');
    stack.devControls!.grant();
    expect(stack.source.get().isEntitled).toBe(true);
    const { current } = await stack.client.getOfferings();
    expect(current?.plans.length).toBeGreaterThan(0);
  });

  it('a build that is not allowed the fake store cannot unlock itself, even through apply', () => {
    const stack = createPurchasesStack(null, false);
    expect(stack.devControls).toBeNull();
    stack.source.apply({
      status: 'active',
      isEntitled: true,
      expiresAt: null,
      willRenew: true,
      managementUrl: null,
    });
    expect(stack.source.get().isEntitled).toBe(false);
  });

  it('a real key always wins over the fake store', () => {
    const stack = createPurchasesStack('goog_key', true);
    expect(Purchases.configure).toHaveBeenCalledWith({ apiKey: 'goog_key' });
    expect(stack.devControls).toBeNull();
  });
});
