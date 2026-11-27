import { isEntitledStatus, makeEntitlementState, type EntitlementStatus } from './types';

describe('entitlement status', () => {
  it.each<[EntitlementStatus, boolean]>([
    ['active', true],
    ['trial', true],
    ['grace', true],
    ['billing_issue', false],
    ['expired', false],
    ['none', false],
    ['loading', false],
    ['unverified', false],
  ])('%s -> entitled=%s', (status, entitled) => {
    expect(isEntitledStatus(status)).toBe(entitled);
    expect(makeEntitlementState(status).isEntitled).toBe(entitled);
  });

  it('defaults optional fields to null', () => {
    expect(makeEntitlementState('active')).toEqual({
      status: 'active',
      isEntitled: true,
      expiresAt: null,
      willRenew: null,
      managementUrl: null,
    });
  });
});
