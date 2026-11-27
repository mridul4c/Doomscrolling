import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';

import { TODAY_REFRESH_MS } from '@/product/config/usage';
import { createTestApp } from '@/product/testing/appTestUtils';

import { captureAppState, createTestUsage, day } from './testing';
import { useUsageSync } from './useUsageSync';

let appState: ReturnType<typeof captureAppState>;
beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 27, 9, 0, 0) });
  appState = captureAppState();
});
afterEach(() => {
  appState.restore();
  jest.useRealTimers();
});

async function setup({ granted = true, plan = true } = {}) {
  const app = createTestApp();
  if (plan)
    app.data.ensurePlan({
      age: '25_34',
      screen_time: 6,
      commitment: 'serious',
      apps: ['instagram'],
    });
  const usage = createTestUsage({ granted });
  usage.phone.state.days['2026-11-27'] = day('2026-11-27', 2, { 'com.instagram.android': 1 });
  const wrapper = ({ children }: { children: ReactNode }) => app.wrap(usage.wrap(children));
  const hook = await renderHook(() => useUsageSync(), { wrapper });
  await act(async () => {});
  return { ...app, ...usage, hook };
}

describe('useUsageSync', () => {
  it('reads the plan days from the phone as soon as it starts', async () => {
    const t = await setup();
    expect(t.phone.readDays).toHaveBeenCalledWith(['2026-11-27'], ['com.instagram.android']);
    expect(t.data.store.get().usage.map((r) => [r.localDate, r.ms])).toEqual([
      ['2026-11-27', 2 * 3_600_000],
    ]);
  });

  it('refreshes today every minute', async () => {
    const t = await setup();
    t.phone.readDays.mockClear();
    t.phone.state.days['2026-11-27'] = day('2026-11-27', 3);
    await act(async () => void jest.advanceTimersByTime(TODAY_REFRESH_MS));
    expect(t.phone.readDays).toHaveBeenCalledTimes(1);
    expect(t.data.store.get().usage[0].ms).toBe(3 * 3_600_000);
  });

  it('reads the whole range again when the app returns to the foreground', async () => {
    const t = await setup();
    t.phone.readDays.mockClear();
    await act(async () => appState.emit('active'));
    expect(t.phone.readDays).toHaveBeenCalledTimes(1);
  });

  it('does not read while the app is in the background', async () => {
    const t = await setup();
    t.phone.readDays.mockClear();
    const original = Object.getOwnPropertyDescriptor(AppState, 'currentState')!;
    Object.defineProperty(AppState, 'currentState', { ...original, value: 'background' });
    try {
      await act(async () => void jest.advanceTimersByTime(TODAY_REFRESH_MS * 3));
      expect(t.phone.readDays).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(AppState, 'currentState', original);
    }
  });

  it('stays quiet without access', async () => {
    const t = await setup({ granted: false });
    await act(async () => void jest.advanceTimersByTime(TODAY_REFRESH_MS * 3));
    expect(t.phone.readDays).not.toHaveBeenCalled();
  });

  it('stays quiet before the plan has started', async () => {
    const t = await setup({ plan: false });
    await act(async () => void jest.advanceTimersByTime(TODAY_REFRESH_MS * 3));
    expect(t.phone.readDays).not.toHaveBeenCalled();
  });

  it('starts as soon as access is granted', async () => {
    const t = await setup({ granted: false });
    t.phone.state.granted = true;
    await act(async () => t.access.refresh());
    expect(t.phone.readDays).toHaveBeenCalled();
  });

  it('notices access being switched off during a read', async () => {
    const t = await setup();
    t.phone.state.granted = false;
    await act(async () => void jest.advanceTimersByTime(TODAY_REFRESH_MS));
    expect(t.access.store.get().status).toBe('not_granted');
  });

  it('stops timers when unmounted', async () => {
    const t = await setup();
    await t.hook.unmount();
    t.phone.readDays.mockClear();
    await act(async () => void jest.advanceTimersByTime(TODAY_REFRESH_MS * 3));
    expect(t.phone.readDays).not.toHaveBeenCalled();
    expect(appState.count()).toBe(0);
  });
});
