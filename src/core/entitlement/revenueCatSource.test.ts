import { AppState } from 'react-native';

import type { CustomerInfoLike } from './customerInfo';
import { createRevenueCatEntitlementSource, type EntitlementSdk } from './revenueCatSource';
import { makeEntitlementState } from './types';

const info = (active: boolean): CustomerInfoLike => ({
  managementURL: null,
  entitlements: {
    all: {
      pro: {
        isActive: active,
        willRenew: active,
        periodType: 'NORMAL',
        expirationDateMillis: active ? Date.now() + 1e9 : Date.now() - 1e9,
        billingIssueDetectedAt: null,
      },
    },
  },
});

type Listener = (i: CustomerInfoLike) => void;

function fakeSdk(initial: () => Promise<CustomerInfoLike>) {
  const listeners = new Set<Listener>();
  const sdk: jest.Mocked<EntitlementSdk> = {
    getCustomerInfo: jest.fn(initial),
    invalidateCustomerInfoCache: jest.fn(() => Promise.resolve()),
    addCustomerInfoUpdateListener: jest.fn((l: Listener) => void listeners.add(l)),
    removeCustomerInfoUpdateListener: jest.fn((l: Listener) => listeners.delete(l)),
  };
  return { sdk, emit: (i: CustomerInfoLike) => listeners.forEach((l) => l(i)), listeners };
}

describe('createRevenueCatEntitlementSource', () => {
  it('starts as loading, then resolves from customer info', async () => {
    const { sdk } = fakeSdk(async () => info(true));
    const source = createRevenueCatEntitlementSource({ sdk, entitlementId: 'pro' });
    expect(source.get().status).toBe('loading');
    await source.refresh();
    expect(source.get()).toMatchObject({ status: 'active', isEntitled: true });
  });

  it('is "unverified", not "none", when offline with nothing cached', async () => {
    const { sdk } = fakeSdk(async () => {
      throw new Error('offline');
    });
    const source = createRevenueCatEntitlementSource({ sdk, entitlementId: 'pro' });
    await source.refresh();
    expect(source.get().status).toBe('unverified');
  });

  it('keeps the last known state when a later refresh fails', async () => {
    let fail = false;
    const { sdk } = fakeSdk(async () => {
      if (fail) throw new Error('offline');
      return info(true);
    });
    const source = createRevenueCatEntitlementSource({ sdk, entitlementId: 'pro' });
    await source.refresh();
    fail = true;
    await source.refresh();
    expect(source.get().status).toBe('active');
  });

  it('gives up after the timeout instead of hanging on the splash', async () => {
    jest.useFakeTimers();
    const { sdk } = fakeSdk(() => new Promise(() => {}));
    const source = createRevenueCatEntitlementSource({
      sdk,
      entitlementId: 'pro',
      timeoutMs: 5000,
    });
    const pending = source.refresh();
    await jest.advanceTimersByTimeAsync(5001);
    await pending;
    expect(source.get().status).toBe('unverified');
    jest.useRealTimers();
  });

  it('retry bypasses the cache and recovers from unverified', async () => {
    let online = false;
    const { sdk } = fakeSdk(async () => {
      if (!online) throw new Error('offline');
      return info(true);
    });
    const source = createRevenueCatEntitlementSource({ sdk, entitlementId: 'pro' });
    await source.refresh();
    expect(source.get().status).toBe('unverified');

    online = true;
    await source.retry();
    expect(sdk.invalidateCustomerInfoCache).toHaveBeenCalled();
    expect(source.get().status).toBe('active');
  });

  it('follows live updates (renewal, expiry, refund) and notifies subscribers', async () => {
    const { sdk, emit } = fakeSdk(async () => info(true));
    const source = createRevenueCatEntitlementSource({ sdk, entitlementId: 'pro' });
    const seen: string[] = [];
    const unsubscribe = source.subscribe((s) => seen.push(s.status));
    await source.refresh();

    emit(info(false));
    expect(source.get().status).toBe('expired');
    expect(seen).toEqual(['active', 'expired']);

    unsubscribe();
    expect(sdk.removeCustomerInfoUpdateListener).toHaveBeenCalled();
    emit(info(true));
    expect(seen).toEqual(['active', 'expired']);
  });

  it('applies a known state immediately (after a purchase)', () => {
    const { sdk } = fakeSdk(async () => info(false));
    const source = createRevenueCatEntitlementSource({ sdk, entitlementId: 'pro' });
    source.apply(makeEntitlementState('trial'));
    expect(source.get()).toMatchObject({ status: 'trial', isEntitled: true });
  });

  it('re-checks when the app returns to the foreground', async () => {
    let onChange: ((s: string) => void) | undefined;
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _: string,
      handler: (s: string) => void,
    ) => {
      onChange = handler;
      return { remove: jest.fn() };
    }) as never);
    const { sdk } = fakeSdk(async () => info(true));
    const source = createRevenueCatEntitlementSource({ sdk, entitlementId: 'pro' });
    source.subscribe(() => {});
    onChange?.('background');
    expect(sdk.getCustomerInfo).not.toHaveBeenCalled();
    onChange?.('active');
    expect(sdk.getCustomerInfo).toHaveBeenCalledTimes(1);
    jest.restoreAllMocks();
  });
});
