import { createDevEntitlementSource, createUnconfiguredEntitlementSource } from './devSource';
import { makeEntitlementState } from './types';

describe('createDevEntitlementSource', () => {
  it('starts locked and unlocks and locks when enabled', () => {
    const source = createDevEntitlementSource({ enabled: true });
    expect(source.get().status).toBe('none');
    source.grant();
    expect(source.get()).toMatchObject({ status: 'active', isEntitled: true });
    source.revoke();
    expect(source.get().isEntitled).toBe(false);
    source.apply(makeEntitlementState('trial'));
    expect(source.get().status).toBe('trial');
  });

  it('does nothing at all when disabled, so a normal release build cannot unlock itself', () => {
    const source = createDevEntitlementSource({ enabled: false });
    source.grant();
    source.apply(makeEntitlementState('active'));
    expect(source.get().status).toBe('none');
    expect(source.get().isEntitled).toBe(false);
  });

  it('is enabled by default in development (Jest runs with __DEV__ on)', () => {
    const source = createDevEntitlementSource();
    source.grant();
    expect(source.get().isEntitled).toBe(true);
  });

  it('notifies subscribers of changes', () => {
    const source = createDevEntitlementSource({ enabled: true });
    const seen = jest.fn();
    const unsubscribe = source.subscribe(seen);
    source.grant();
    expect(seen).toHaveBeenCalledWith(expect.objectContaining({ status: 'active' }));
    unsubscribe();
    source.revoke();
    expect(seen).toHaveBeenCalledTimes(1);
  });
});

describe('createUnconfiguredEntitlementSource', () => {
  it('never unlocks', () => {
    const source = createUnconfiguredEntitlementSource();
    source.apply(makeEntitlementState('active'));
    expect(source.get()).toMatchObject({ status: 'unverified', isEntitled: false });
  });
});
