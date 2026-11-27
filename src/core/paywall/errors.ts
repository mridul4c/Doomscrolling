import type { FailureReason } from './types';

/**
 * RevenueCat `PURCHASES_ERROR_CODE` values. Kept as literals so this stays pure; a test checks
 * them against the SDK's own enum.
 */
export const RC_CODE = {
  PURCHASE_CANCELLED: '1',
  STORE_PROBLEM: '2',
  PURCHASE_NOT_ALLOWED: '3',
  PURCHASE_INVALID: '4',
  PRODUCT_NOT_AVAILABLE: '5',
  PRODUCT_ALREADY_PURCHASED: '6',
  NETWORK: '10',
  PAYMENT_PENDING: '20',
  PRODUCT_REQUEST_TIMED_OUT: '32',
  API_ENDPOINT_BLOCKED: '33',
  OFFLINE_CONNECTION: '35',
  TEST_STORE_SIMULATED_PURCHASE: '42',
} as const;

export type ClassifiedError =
  | { kind: 'cancelled' }
  | { kind: 'pending' }
  | { kind: 'failed'; reason: FailureReason; retryable: boolean };

const NETWORK_CODES: ReadonlySet<string> = new Set([
  RC_CODE.NETWORK,
  RC_CODE.OFFLINE_CONNECTION,
  RC_CODE.PRODUCT_REQUEST_TIMED_OUT,
  RC_CODE.API_ENDPOINT_BLOCKED,
]);

/** Turns whatever a purchase or restore threw into something the UI can act on. */
export function classifyPurchaseError(error: unknown): ClassifiedError {
  const e = (error ?? {}) as { code?: unknown; userCancelled?: unknown };
  const code = e.code === undefined || e.code === null ? '' : String(e.code);

  if (e.userCancelled === true || code === RC_CODE.PURCHASE_CANCELLED) return { kind: 'cancelled' };
  // Google Play "pending" purchases (slow cards, cash and carrier billing, common in India):
  // not a failure; access arrives later through the customer-info listener.
  if (code === RC_CODE.PAYMENT_PENDING) return { kind: 'pending' };
  if (code === RC_CODE.PRODUCT_ALREADY_PURCHASED) {
    return { kind: 'failed', reason: 'already_owned', retryable: false };
  }
  if (NETWORK_CODES.has(code)) return { kind: 'failed', reason: 'network', retryable: true };
  if (code === RC_CODE.STORE_PROBLEM || code === RC_CODE.TEST_STORE_SIMULATED_PURCHASE) {
    return { kind: 'failed', reason: 'store', retryable: true };
  }
  if (code === RC_CODE.PURCHASE_NOT_ALLOWED || code === RC_CODE.PURCHASE_INVALID) {
    return { kind: 'failed', reason: 'not_allowed', retryable: false };
  }
  if (code === RC_CODE.PRODUCT_NOT_AVAILABLE) {
    return { kind: 'failed', reason: 'unavailable', retryable: false };
  }
  return { kind: 'failed', reason: 'unknown', retryable: true };
}
