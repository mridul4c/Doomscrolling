import { act, renderHook } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

import { createAnalytics, initAnalytics } from '../analytics';
import { makeEntitlementState } from '../entitlement/types';
import { resetExitOfferSession } from './exitSession';
import { fakeClient, offering, offerings } from './testing/fixtures';
import type { PurchasesClient } from './types';
import { usePaywall, type PaywallMessages } from './usePaywall';

const messages: PaywallMessages = {
  failures: {
    network: 'network',
    store: 'store',
    not_allowed: 'not_allowed',
    unavailable: 'unavailable',
    already_owned: 'already_owned',
    entitlement_missing: 'entitlement_missing',
    unknown: 'unknown',
  },
  pending: 'pending',
  cancelled: 'cancelled',
  restoreNothing: 'nothing',
  restoreSuccess: 'restored',
};

type Event = { name: string; params: Record<string, unknown> };
let events: Event[];
const names = () => events.map((e) => e.name);
const named = (name: string) => events.filter((e) => e.name === name).map((e) => e.params);

beforeEach(() => {
  events = [];
  resetExitOfferSession();
  initAnalytics(
    createAnalytics([
      {
        name: 'test',
        logEvent: (name, params) => events.push({ name, params }),
        setUserProperty: jest.fn(),
        setCollectionEnabled: jest.fn(),
        reset: jest.fn(),
      },
    ]),
  );
});
afterEach(() => jest.restoreAllMocks());

async function setup(
  client: PurchasesClient = fakeClient(),
  extra: Partial<Parameters<typeof usePaywall>[0]> = {},
) {
  const onEntitlement = jest.fn();
  const view = await renderHook(() =>
    usePaywall({
      client,
      exitOfferingId: 'exit_offer',
      fallbackPlan: 'weekly',
      planOrder: ['weekly', 'annual'],
      messages,
      onEntitlement,
      ...extra,
    }),
  );
  await act(async () => {});
  return { ...view, onEntitlement };
}

describe('loading', () => {
  it('loads the offering, preselects the fallback plan and reports paywall_viewed once', async () => {
    const { result, rerender } = await setup();
    expect(result.current.status).toBe('ready');
    expect(result.current.plans.map((p) => p.id)).toEqual(['$rc_weekly', '$rc_annual']);
    expect(result.current.selectedPlan?.id).toBe('$rc_weekly');
    expect(named('paywall_viewed')).toEqual([{ variant: 'default', offering_id: 'default' }]);

    await rerender({});
    expect(named('paywall_viewed')).toHaveLength(1);
  });

  it('uses the offering metadata for the default plan and the analytics variant', async () => {
    const client = fakeClient({
      getOfferings: jest.fn(async () =>
        offerings(
          offering({ id: 'exp_b', metadata: { defaultPlan: 'annual', variant: 'annual_first' } }),
        ),
      ),
    });
    const { result } = await setup(client);
    expect(result.current.selectedPlan?.id).toBe('$rc_annual');
    expect(named('paywall_viewed')).toEqual([{ variant: 'annual_first', offering_id: 'exp_b' }]);
  });

  it('shows an error state on failure and recovers on retry', async () => {
    const getOfferings = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(offerings());
    const { result } = await setup(fakeClient({ getOfferings }));
    expect(result.current.status).toBe('error');
    expect(names()).not.toContain('paywall_viewed');

    await act(async () => void (await result.current.reload()));
    expect(result.current.status).toBe('ready');
  });

  it('treats a missing or empty offering as an error', async () => {
    const none = await setup(
      fakeClient({ getOfferings: jest.fn(async () => ({ current: null, byId: {} })) }),
    );
    expect(none.result.current.status).toBe('error');
    const empty = await setup(
      fakeClient({ getOfferings: jest.fn(async () => offerings(offering({ plans: [] }))) }),
    );
    expect(empty.result.current.status).toBe('error');
  });
});

describe('selection', () => {
  it('switches plan and reports plan_selected only for real changes', async () => {
    const { result } = await setup();
    await act(async () => result.current.select('$rc_weekly')); // already selected
    expect(named('plan_selected')).toHaveLength(0);

    await act(async () => result.current.select('$rc_annual'));
    expect(result.current.selectedPlan?.id).toBe('$rc_annual');
    expect(named('plan_selected')).toEqual([{ package_id: '$rc_annual', offering_id: 'default' }]);
  });
});

describe('purchase', () => {
  it('buys the selected plan, reports trial_started + purchase_completed, and unlocks', async () => {
    const client = fakeClient();
    const { result, onEntitlement } = await setup(client);
    await act(async () => void (await result.current.purchase()));

    expect(client.purchase).toHaveBeenCalledWith('default', '$rc_weekly');
    expect(named('purchase_completed')).toEqual([
      { package_id: '$rc_weekly', offering_id: 'default', is_trial: true },
    ]);
    expect(named('trial_started')).toHaveLength(1);
    expect(onEntitlement).toHaveBeenCalledWith(expect.objectContaining({ status: 'trial' }));
  });

  it('does not report a trial for a paid purchase', async () => {
    const client = fakeClient({
      purchase: jest.fn(async () => ({
        kind: 'success' as const,
        entitlement: makeEntitlementState('active'),
      })),
    });
    const { result } = await setup(client);
    await act(async () => result.current.select('$rc_annual'));
    await act(async () => void (await result.current.purchase()));
    expect(named('purchase_completed')[0]).toMatchObject({ is_trial: false });
    expect(names()).not.toContain('trial_started');
  });

  it('reassures after a cancellation, and shows the exit offer once', async () => {
    const client = fakeClient({ purchase: jest.fn(async () => ({ kind: 'cancelled' as const })) });
    const { result } = await setup(client);
    expect(result.current.exitOffer.visible).toBe(false);
    await act(async () => void (await result.current.purchase()));
    expect(result.current.exitOffer.visible).toBe(true);
    expect(named('exit_offer_viewed')).toEqual([
      { offering_id: 'exit_offer', trigger: 'purchase_cancelled' },
    ]);

    // Cancelling the exit offer itself, or the plan again, does not bring it back.
    await act(async () => void result.current.exitOffer.dismiss());
    await act(async () => void (await result.current.purchase()));
    expect(result.current.exitOffer.visible).toBe(false);
    expect(named('exit_offer_viewed')).toHaveLength(1);
  });

  it('records a cancellation without an error message', async () => {
    const client = fakeClient({ purchase: jest.fn(async () => ({ kind: 'cancelled' as const })) });
    const { result, onEntitlement } = await setup(client);
    await act(async () => void (await result.current.purchase()));
    expect(named('purchase_failed')).toEqual([{ reason: 'cancelled', package_id: '$rc_weekly' }]);
    expect(result.current.message).toEqual({ kind: 'info', text: 'cancelled' });
    expect(onEntitlement).not.toHaveBeenCalled();
  });

  it('explains a pending payment and does not call it a failure', async () => {
    const client = fakeClient({ purchase: jest.fn(async () => ({ kind: 'pending' as const })) });
    const { result } = await setup(client);
    await act(async () => void (await result.current.purchase()));
    expect(result.current.message).toEqual({ kind: 'pending', text: 'pending' });
    expect(names()).not.toContain('purchase_failed');
  });

  it('shows a specific message and reports the reason on failure', async () => {
    const client = fakeClient({
      purchase: jest.fn(async () => ({
        kind: 'failed' as const,
        reason: 'network' as const,
        retryable: true,
      })),
    });
    const { result, onEntitlement } = await setup(client);
    await act(async () => void (await result.current.purchase()));
    expect(result.current.message).toEqual({ kind: 'error', text: 'network' });
    expect(named('purchase_failed')).toEqual([{ reason: 'network', package_id: '$rc_weekly' }]);
    expect(onEntitlement).not.toHaveBeenCalled();
  });

  it('restores automatically when the plan is already owned', async () => {
    const client = fakeClient({
      purchase: jest.fn(async () => ({
        kind: 'failed' as const,
        reason: 'already_owned' as const,
        retryable: false,
      })),
      restore: jest.fn(async () => ({
        kind: 'restored' as const,
        entitlement: makeEntitlementState('active'),
      })),
    });
    const { result, onEntitlement } = await setup(client);
    await act(async () => void (await result.current.purchase()));
    await act(async () => {});
    expect(client.restore).toHaveBeenCalled();
    expect(onEntitlement).toHaveBeenCalledWith(expect.objectContaining({ status: 'active' }));
    // An automatic recovery is not a user tap on "Restore".
    expect(names()).not.toContain('restore_tapped');
  });

  it('ignores a second tap while a purchase is running', async () => {
    let finish!: () => void;
    const client = fakeClient({
      purchase: jest.fn(
        () =>
          new Promise((resolve) => {
            finish = () => resolve({ kind: 'cancelled' as const });
          }),
      ),
    });
    const { result } = await setup(client);
    await act(async () => void result.current.purchase());
    expect(result.current.purchasing).toBe(true);
    await act(async () => void result.current.purchase());
    expect(client.purchase).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(result.current.purchasing).toBe(false);
  });
});

describe('restore', () => {
  it.each([
    [
      { kind: 'restored' as const, entitlement: makeEntitlementState('active') },
      'restored',
      'restored',
    ],
    [{ kind: 'nothing' as const }, 'nothing_to_restore', 'nothing'],
    [{ kind: 'failed' as const, reason: 'network' as const }, 'error', 'network'],
  ])('%j → outcome %s', async (outcome, tracked, text) => {
    const client = fakeClient({ restore: jest.fn(async () => outcome) });
    const { result, onEntitlement } = await setup(client);
    await act(async () => void (await result.current.restore()));
    expect(named('restore_tapped')).toEqual([{ outcome: tracked }]);
    expect(result.current.message?.text).toBe(text);
    expect(onEntitlement).toHaveBeenCalledTimes(outcome.kind === 'restored' ? 1 : 0);
  });
});

describe('exit offer', () => {
  type Handler = Parameters<typeof BackHandler.addEventListener>[1];
  const captureBack = () => {
    const handlers: Handler[] = [];
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, handler) => {
      handlers.push(handler);
      return { remove: jest.fn(() => handlers.splice(handlers.indexOf(handler), 1)) };
    });
    return () => handlers[handlers.length - 1]({} as Parameters<Handler>[0]);
  };

  it('shows the discounted offer on the first back press, then lets back through', async () => {
    const press = captureBack();
    const { result } = await setup();
    expect(result.current.exitOffer.offering?.id).toBe('exit_offer');

    await act(async () => void expect(press()).toBe(true));
    expect(result.current.exitOffer.visible).toBe(true);
    expect(named('exit_offer_viewed')).toEqual([{ offering_id: 'exit_offer', trigger: 'back' }]);

    // Back while the offer is open closes it and returns to the paywall.
    await act(async () => void expect(press()).toBe(true));
    expect(result.current.exitOffer.visible).toBe(false);

    // The offer is shown once: now back leaves the app.
    expect(press()).toBe(false);
    expect(named('exit_offer_viewed')).toHaveLength(1);
  });

  it('closes via "No thanks" and keeps the paywall (and its locked app) in place', async () => {
    const press = captureBack();
    const { result, onEntitlement } = await setup();
    await act(async () => void press());
    await act(async () => result.current.exitOffer.dismiss());
    expect(result.current.exitOffer.visible).toBe(false);
    expect(onEntitlement).not.toHaveBeenCalled();
  });

  it('reports exit_offer_converted along with the purchase', async () => {
    const press = captureBack();
    const client = fakeClient({
      purchase: jest.fn(async () => ({
        kind: 'success' as const,
        entitlement: makeEntitlementState('active'),
      })),
    });
    const { result, onEntitlement } = await setup(client);
    await act(async () => void press());
    await act(async () => void (await result.current.exitOffer.purchase('$rc_annual')));

    expect(client.purchase).toHaveBeenCalledWith('exit_offer', '$rc_annual');
    expect(named('exit_offer_converted')).toEqual([
      { package_id: '$rc_annual', offering_id: 'exit_offer' },
    ]);
    expect(named('purchase_completed')[0]).toMatchObject({
      offering_id: 'exit_offer',
      is_trial: false,
    });
    expect(result.current.exitOffer.visible).toBe(false);
    expect(onEntitlement).toHaveBeenCalled();
  });

  it('does not intercept back when there is no exit offer, or it is turned off', async () => {
    const press = captureBack();
    await setup(
      fakeClient({
        getOfferings: jest.fn(async () => ({ current: offering(), byId: { default: offering() } })),
      }),
    );
    expect(press()).toBe(false);
    resetExitOfferSession();

    const press2 = captureBack();
    await setup(fakeClient(), { exitOfferingId: null });
    expect(press2()).toBe(false);
  });

  it('leaves back alone while another screen is on top', async () => {
    const press = captureBack();
    await setup(fakeClient(), { backEnabled: false });
    expect(() => press()).toThrow(); // no handler registered at all
  });

  it('does not open the offer while a purchase is in flight', async () => {
    const press = captureBack();
    let finish!: () => void;
    const client = fakeClient({
      purchase: jest.fn(
        () => new Promise((resolve) => (finish = () => resolve({ kind: 'cancelled' as const }))),
      ),
    });
    const { result } = await setup(client);
    await act(async () => void result.current.purchase());
    expect(press()).toBe(false);
    await act(async () => finish());
  });
});
