import { act, render, renderHook, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Linking, Text } from 'react-native';

import { EntitlementProvider } from '@/core/entitlement';
import { makeEntitlementState, type EntitlementSource } from '@/core/entitlement';
import { fakeNotifications } from '@/core/notifications/testing';
import { createMemoryKv } from '@/core/storage';
import { createStore } from '@/core/state/store';
import { createTestApp } from '@/product/testing/appTestUtils';
import { captureAppState } from '@/product/usage/testing';

import { RemindersProvider, useReminders, useReminderSync } from './context';
import { createReminderService } from './service';

const NOW = new Date(2026, 10, 27, 6, 0);
let appState: ReturnType<typeof captureAppState>;
beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  appState = captureAppState();
});
afterEach(() => {
  appState.restore();
  jest.useRealTimers();
});

function entitlementSource(initial = makeEntitlementState('active')) {
  const store = createStore(initial);
  const source: EntitlementSource = {
    get: store.get,
    subscribe: (listener) => store.subscribe(() => listener(store.get())),
    refresh: async () => {},
    retry: async () => {},
    apply: (state) => store.set(state),
  };
  return { source, set: (state: typeof initial) => store.set(state) };
}

async function setup(permission: Parameters<typeof fakeNotifications>[0] = {}) {
  const app = createTestApp();
  app.data.ensurePlan({ age: '25_34', screen_time: 6, commitment: 'serious', apps: ['instagram'] });
  const phone = fakeNotifications(permission);
  const service = createReminderService({
    client: phone.client,
    kv: createMemoryKv(),
    now: () => new Date(),
  });
  const entitlement = entitlementSource();
  const wrapper = ({ children }: { children: ReactNode }) =>
    app.wrap(
      <EntitlementProvider source={entitlement.source}>
        <RemindersProvider service={service}>{children}</RemindersProvider>
      </EntitlementProvider>,
    );
  return { ...app, phone, service, entitlement, wrapper };
}

describe('useReminderSync', () => {
  it('schedules the plan on start, and settles (no re-sync loop)', async () => {
    const t = await setup();
    await renderHook(() => useReminderSync(), { wrapper: t.wrapper });
    await act(async () => {});
    await act(async () => void jest.advanceTimersByTime(5000));
    expect(t.phone.scheduled.size).toBe(14);
    // 14 scheduled once; a loop would keep cancelling and re-scheduling
    expect(t.phone.calls.schedule).toHaveBeenCalledTimes(14);
    expect(t.phone.calls.cancel).not.toHaveBeenCalled();
  });

  it("drops today's reminder as soon as the task is completed", async () => {
    const t = await setup();
    await renderHook(() => useReminderSync(), { wrapper: t.wrapper });
    await act(async () => {});
    expect(t.phone.scheduled.has('daily:2026-11-27')).toBe(true);

    await act(async () => t.data.completeTask(1));
    expect(t.phone.scheduled.has('daily:2026-11-27')).toBe(false);
  });

  it('re-plans when the user changes a time', async () => {
    const t = await setup();
    await renderHook(() => useReminderSync(), { wrapper: t.wrapper });
    await act(async () => {});
    await act(async () => t.service.setTime('evening', { hour: 21, minute: 30 }));
    expect(t.phone.scheduled.get('evening:2026-11-28')!.reminder.at.getHours()).toBe(21);
  });

  it('adds the trial reminder when a trial starts, and removes it when it is cancelled', async () => {
    const t = await setup();
    await renderHook(() => useReminderSync(), { wrapper: t.wrapper });
    await act(async () => {});
    expect(t.phone.scheduled.has('trial-end')).toBe(false);

    const ends = new Date(NOW.getTime() + 3 * 86_400_000);
    await act(async () =>
      t.entitlement.set(makeEntitlementState('trial', { expiresAt: ends, willRenew: true })),
    );
    expect(t.phone.scheduled.has('trial-end')).toBe(true);

    await act(async () =>
      t.entitlement.set(makeEntitlementState('trial', { expiresAt: ends, willRenew: false })),
    );
    expect(t.phone.scheduled.has('trial-end')).toBe(false);
  });

  it('schedules nothing without permission', async () => {
    const t = await setup({ status: 'denied', canAskAgain: false });
    await renderHook(() => useReminderSync(), { wrapper: t.wrapper });
    await act(async () => {});
    expect(t.phone.scheduled.size).toBe(0);
  });

  it('starts scheduling when permission is granted later (back from Android settings)', async () => {
    const t = await setup({ status: 'denied', canAskAgain: false });
    await renderHook(() => useReminderSync(), { wrapper: t.wrapper });
    await act(async () => {});
    t.phone.permission = { status: 'granted', canAskAgain: true };
    await act(async () => appState.emit('active'));
    expect(t.phone.scheduled.size).toBe(14);
  });

  it('does nothing without a provider', async () => {
    const t = await setup();
    await renderHook(() => useReminderSync(), { wrapper: ({ children }) => t.wrap(children) });
    await act(async () => {});
    expect(t.phone.scheduled.size).toBe(0);
  });
});

describe('useReminders', () => {
  it('is unsupported without a provider', async () => {
    const { result } = await renderHook(() => useReminders());
    expect(result.current.state.supported).toBe(false);
    expect(result.current.on).toBe(false);
    expect(await result.current.setEnabled(true)).toBe(false);
    expect(() => result.current.setTime('morning', { hour: 8, minute: 0 })).not.toThrow();
  });

  it('reflects permission: on only when wanted and allowed', async () => {
    const t = await setup({ status: 'granted' });
    function Probe() {
      const r = useReminders();
      return (
        <Text testID="probe">{`${r.on}|${r.blocked}|${r.state.permission?.status ?? 'unknown'}`}</Text>
      );
    }
    await render(t.wrapper({ children: <Probe /> }));
    await act(async () => {});
    expect(screen.getByTestId('probe').props.children).toBe('true|false|granted');

    t.phone.permission = { status: 'denied', canAskAgain: false };
    await act(async () => appState.emit('active'));
    expect(screen.getByTestId('probe').props.children).toBe('false|true|denied');
  });

  it('opens the system settings', async () => {
    const spy = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    try {
      const t = await setup();
      const { result } = await renderHook(() => useReminders(), { wrapper: t.wrapper });
      result.current.openSystemSettings();
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
