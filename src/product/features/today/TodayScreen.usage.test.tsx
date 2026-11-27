import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { usageCopy } from '@/product/config/usageCopy';
import { createTestApp } from '@/product/testing/appTestUtils';
import { createTestUsage } from '@/product/usage/testing';

import { TodayScreen } from './TodayScreen';

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 10, 27, 9, 0, 0) }));
afterEach(() => jest.useRealTimers());

const TRACKED_TODAY = [
  { localDate: '2026-11-27', packageName: '', ms: 3 * 3_600_000, source: 'tracked' as const },
];

async function renderToday(options: Parameters<typeof createTestUsage>[0] | 'none') {
  const app = createTestApp();
  const usage = options === 'none' ? null : createTestUsage(options);
  const wrapped: ReactNode = (
    <TodayScreen onUrge={jest.fn()} onCheckin={jest.fn()} onMilestone={jest.fn()} />
  );
  await render(app.wrap(usage ? usage.wrap(wrapped) : wrapped));
  await act(async () => {});
  return { app, usage };
}

const absent = (id: string) => expect(screen.queryByTestId(id)).toBeNull();

describe('TodayScreen: automatic tracking', () => {
  it('without tracking support, shows no card and keeps the manual check-in', async () => {
    await renderToday('none');
    absent('usage-card');
    expect(screen.getByTestId('checkin-button')).toBeTruthy();
  });

  it('offers to turn tracking on when it is off', async () => {
    await renderToday({ granted: false });
    expect(screen.getByText(usageCopy.todayCard.title)).toBeTruthy();
    expect(screen.getByTestId('checkin-button')).toBeTruthy();
  });

  it('"Turn on" opens the explainer from settings', async () => {
    const { usage } = await renderToday({ granted: false });
    await fireEvent.press(screen.getByTestId('usage-turn-on'));
    expect(usage!.access.store.get().explainer).toEqual({ phase: 'explain', source: 'settings' });
  });

  it('"Not now" hides the card for good', async () => {
    const { usage } = await renderToday({ granted: false });
    await fireEvent.press(screen.getByTestId('usage-later'));
    absent('usage-card');
    expect(usage!.access.store.get().declined).toBe(true);
    expect(screen.getByTestId('checkin-button')).toBeTruthy();
  });

  it('does not offer it again to someone who already said no', async () => {
    const t = createTestUsage({ granted: false });
    t.kv.set('usage:declined', '1');
    const again = createTestUsage({ granted: false }, t.kv);
    const app = createTestApp();
    await render(
      app.wrap(
        again.wrap(
          <TodayScreen onUrge={jest.fn()} onCheckin={jest.fn()} onMilestone={jest.fn()} />,
        ),
      ),
    );
    await act(async () => {});
    absent('usage-card');
  });

  it('when granted but nothing is tracked yet, there is no card and check-in stays', async () => {
    await renderToday({ granted: true });
    absent('usage-card');
    absent('tracked-note');
    expect(screen.getByTestId('checkin-button')).toBeTruthy();
  });

  it('with a tracked day, shows the real number and drops the manual check-in', async () => {
    const { app } = await renderToday({ granted: true });
    await act(async () => app.data.saveTrackedUsage(TRACKED_TODAY));

    expect(screen.getByTestId('tracked-note')).toBeTruthy();
    expect(screen.getByTestId('score-hint').props.children).toMatch(/3 h/);
    absent('checkin-button');
    absent('usage-card');
  });

  it('a tracked reading takes over from an earlier manual check-in', async () => {
    const { app } = await renderToday({ granted: true });
    await act(async () => app.data.saveCheckin('2026-11-27', 5));
    expect(screen.getByTestId('checkin-button')).toBeTruthy();
    absent('tracked-note');

    await act(async () => app.data.saveTrackedUsage(TRACKED_TODAY));
    expect(screen.getByTestId('score-hint').props.children).toMatch(/3 h/);
    expect(screen.getByTestId('tracked-note')).toBeTruthy();
  });
});
