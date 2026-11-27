import type { ReactNode } from 'react';
import { AppState } from 'react-native';

import { createMemoryKv, type KeyValueStore } from '@/core/storage';
import type { UsageDay } from '../domain/usage';
import { createUsageAccess } from './access';
import type { UsageClient } from './client';
import { UsageProvider } from './context';

/** A pretend Android phone for the screen-time tests. Test-only: never import from app code. */
export type FakePhone = {
  client: UsageClient;
  /** What the "phone" currently reports; tests change these. */
  state: { available: boolean; granted: boolean; days: Record<string, UsageDay> };
  openedSettings: jest.Mock;
  readDays: jest.Mock;
};

export function fakePhone(initial: Partial<FakePhone['state']> = {}): FakePhone {
  const state: FakePhone['state'] = { available: true, granted: false, days: {}, ...initial };
  const openedSettings = jest.fn();
  const readDays = jest.fn(async (dates: readonly string[]) =>
    dates.map((date) => state.days[date] ?? { date, totalMs: 0, perPackageMs: {} }),
  );
  const client: UsageClient = {
    get isAvailable() {
      return state.available;
    },
    hasAccess: () => state.granted,
    openAccessSettings: openedSettings,
    readDays,
  };
  return { client, state, openedSettings, readDays };
}

export type TrackedEvent = { name: string; props: Record<string, unknown> };

export function createTestUsage(
  initial: Partial<FakePhone['state']> = {},
  kv: KeyValueStore = createMemoryKv(),
) {
  const phone = fakePhone(initial);
  const events: TrackedEvent[] = [];
  const access = createUsageAccess({
    client: phone.client,
    kv,
    track: (name, props) => void events.push({ name, props }),
  });
  const wrap = (node: ReactNode) => (
    <UsageProvider access={access} client={phone.client}>
      {node}
    </UsageProvider>
  );
  return { phone, access, events, kv, wrap };
}

export const day = (
  date: string,
  hours: number,
  perPackageHours: Record<string, number> = {},
): UsageDay => ({
  date,
  totalMs: hours * 3_600_000,
  perPackageMs: Object.fromEntries(
    Object.entries(perPackageHours).map(([p, h]) => [p, h * 3_600_000]),
  ),
});

/** Captures the app-state listeners so a test can pretend the app was backgrounded and reopened. */
export function captureAppState() {
  const listeners = new Set<(state: string) => void>();
  const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation(((
    _type: string,
    listener: (state: string) => void,
  ) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  }) as never);
  return {
    emit: (state: string) => listeners.forEach((l) => l(state)),
    count: () => listeners.size,
    restore: () => spy.mockRestore(),
  };
}
