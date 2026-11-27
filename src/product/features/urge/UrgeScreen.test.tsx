import { act, cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

import { createAnalytics, initAnalytics } from '@/core/analytics';
import { haptics } from '@/core/haptics';
import { createTestApp } from '@/product/testing/appTestUtils';

import { UrgeScreen } from './UrgeScreen';

type Event = { name: string; params: Record<string, unknown> };
let events: Event[];

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 10, 27, 21, 0, 0) });
  events = [];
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
afterEach(async () => {
  // Unmount while the fake clock is still installed, so the screen's interval is cleared cleanly.
  await cleanup();
  jest.useRealTimers();
});

async function renderUrge() {
  const app = createTestApp();
  const onClose = jest.fn();
  await render(app.wrap(<UrgeScreen redirectStep="a 10-minute walk" onClose={onClose} />));
  await act(async () => {});
  return { ...app, onClose };
}

const tick = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
const text = (id: string) => screen.getByTestId(id, { includeHiddenElements: true }).props.children;

describe('UrgeScreen', () => {
  it('starts straight away: breathe in, 60 seconds to go, and a redirect idea', async () => {
    await renderUrge();
    expect(text('urge-phase')).toBe('Breathe in');
    expect(text('urge-remaining')).toBe('60s left');
    expect(screen.getByText(/Instead, try a 10-minute walk/)).toBeTruthy();
  });

  it('paces breathing: in, hold, out, then in again', async () => {
    await renderUrge();
    await tick(4250);
    expect(text('urge-phase')).toBe('Hold');
    await tick(1000);
    expect(text('urge-phase')).toBe('Breathe out');
    await tick(5000);
    expect(text('urge-phase')).toBe('Breathe in');
  });

  it('counts down in real time', async () => {
    await renderUrge();
    await tick(30_000);
    expect(text('urge-remaining')).toBe('30s left');
  });

  it('logs an urge resisted after the full 60 seconds, and celebrates it', async () => {
    const { data } = await renderUrge();
    await tick(60_500);

    expect(screen.getByTestId('urge-done')).toBeTruthy();
    expect(text('urge-count')).toBe('That is 1 urge resisted so far.');
    expect(screen.getByText('Now try: a 10-minute walk')).toBeTruthy();
    expect(data.store.get().urges).toEqual([
      { localDate: '2026-11-27', resisted: true, durationS: 60 },
    ]);
    expect(events.find((e) => e.name === 'urge_logged')?.params).toEqual({
      resisted: true,
      duration_s: 60,
    });
    expect(haptics.success).toBeDefined();
  });

  it('counts several urges in the total', async () => {
    const app = createTestApp();
    app.data.logUrge({ resisted: true, durationS: 60 });
    app.data.logUrge({ resisted: false, durationS: 5 });
    await render(app.wrap(<UrgeScreen redirectStep="x" onClose={jest.fn()} />));
    await tick(60_500);
    expect(text('urge-count')).toBe('That is 2 urges resisted so far.');
  });

  it('logs only once even if the timer keeps running', async () => {
    const { data } = await renderUrge();
    await tick(75_000);
    expect(data.store.get().urges).toHaveLength(1);
  });

  it('stopping early logs an urge that was not resisted, with the time elapsed, then closes', async () => {
    const { data, onClose } = await renderUrge();
    await tick(12_300);
    await fireEvent.press(screen.getByTestId('urge-stop'));

    expect(onClose).toHaveBeenCalled();
    expect(data.store.get().urges).toEqual([
      { localDate: '2026-11-27', resisted: false, durationS: 12 },
    ]);
    expect(events.find((e) => e.name === 'urge_logged')?.params).toEqual({
      resisted: false,
      duration_s: 12,
    });
  });

  it('treats the Android back button as stopping early', async () => {
    const handlers: Parameters<typeof BackHandler.addEventListener>[1][] = [];
    const spy = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, handler) => {
      handlers.push(handler);
      return { remove: jest.fn(() => void handlers.splice(handlers.indexOf(handler), 1)) };
    });
    const { data, onClose } = await renderUrge();
    await tick(3000);
    let handled: boolean | null | undefined;
    await act(async () => {
      handled = handlers[handlers.length - 1]({} as never);
    });
    expect(handled).toBe(true);
    expect(onClose).toHaveBeenCalled();
    expect(data.store.get().urges[0]).toMatchObject({ resisted: false, durationS: 3 });
    // Restore only this spy: restoreAllMocks would also reset React Native's own jest mocks.
    spy.mockRestore();
  });

  it('goes back to Today from the finished screen', async () => {
    const { onClose } = await renderUrge();
    await tick(60_500);
    await fireEvent.press(screen.getByTestId('urge-back'));
    expect(onClose).toHaveBeenCalled();
  });
});
