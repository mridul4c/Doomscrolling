import { PURCHASES_ERROR_CODE } from '@revenuecat/purchases-typescript-internal/dist/generated/error-codes';

import { classifyPurchaseError, RC_CODE } from './errors';

describe('RC_CODE', () => {
  it('matches the SDK enum, so a renumbering cannot silently break error handling', () => {
    expect(RC_CODE.PURCHASE_CANCELLED).toBe(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR);
    expect(RC_CODE.STORE_PROBLEM).toBe(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR);
    expect(RC_CODE.PURCHASE_NOT_ALLOWED).toBe(PURCHASES_ERROR_CODE.PURCHASE_NOT_ALLOWED_ERROR);
    expect(RC_CODE.PURCHASE_INVALID).toBe(PURCHASES_ERROR_CODE.PURCHASE_INVALID_ERROR);
    expect(RC_CODE.PRODUCT_NOT_AVAILABLE).toBe(
      PURCHASES_ERROR_CODE.PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR,
    );
    expect(RC_CODE.PRODUCT_ALREADY_PURCHASED).toBe(
      PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR,
    );
    expect(RC_CODE.NETWORK).toBe(PURCHASES_ERROR_CODE.NETWORK_ERROR);
    expect(RC_CODE.PAYMENT_PENDING).toBe(PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR);
    expect(RC_CODE.PRODUCT_REQUEST_TIMED_OUT).toBe(
      PURCHASES_ERROR_CODE.PRODUCT_REQUEST_TIMED_OUT_ERROR,
    );
    expect(RC_CODE.API_ENDPOINT_BLOCKED).toBe(PURCHASES_ERROR_CODE.API_ENDPOINT_BLOCKED);
    expect(RC_CODE.OFFLINE_CONNECTION).toBe(PURCHASES_ERROR_CODE.OFFLINE_CONNECTION_ERROR);
    expect(RC_CODE.TEST_STORE_SIMULATED_PURCHASE).toBe(
      PURCHASES_ERROR_CODE.TEST_STORE_SIMULATED_PURCHASE_ERROR,
    );
  });
});

describe('classifyPurchaseError', () => {
  it('treats user cancellation as cancelled, not as an error', () => {
    expect(classifyPurchaseError({ code: '1', userCancelled: true })).toEqual({
      kind: 'cancelled',
    });
    expect(classifyPurchaseError({ userCancelled: true })).toEqual({ kind: 'cancelled' });
    expect(classifyPurchaseError({ code: 1 })).toEqual({ kind: 'cancelled' });
  });

  it('treats a pending payment as pending, not as a failure', () => {
    expect(classifyPurchaseError({ code: '20' })).toEqual({ kind: 'pending' });
  });

  it('flags an already-owned product so the app can restore it', () => {
    expect(classifyPurchaseError({ code: '6' })).toEqual({
      kind: 'failed',
      reason: 'already_owned',
      retryable: false,
    });
  });

  it.each(['10', '35', '32', '33'])('code %s is a retryable network problem', (code) => {
    expect(classifyPurchaseError({ code })).toEqual({
      kind: 'failed',
      reason: 'network',
      retryable: true,
    });
  });

  it('classifies store, not-allowed and unavailable', () => {
    expect(classifyPurchaseError({ code: '2' })).toMatchObject({
      reason: 'store',
      retryable: true,
    });
    expect(classifyPurchaseError({ code: '3' })).toMatchObject({
      reason: 'not_allowed',
      retryable: false,
    });
    expect(classifyPurchaseError({ code: '4' })).toMatchObject({ reason: 'not_allowed' });
    expect(classifyPurchaseError({ code: '5' })).toMatchObject({
      reason: 'unavailable',
      retryable: false,
    });
  });

  it('falls back to a retryable unknown error for anything else', () => {
    for (const input of [{ code: '999' }, new Error('boom'), null, undefined, 'x']) {
      expect(classifyPurchaseError(input)).toEqual({
        kind: 'failed',
        reason: 'unknown',
        retryable: true,
      });
    }
  });
});
