import { createTestApp, quizAnswers } from '@/product/testing/appTestUtils';

import { datesBetween, HISTORY_DAYS, syncUsage } from './sync';
import { day, fakePhone } from './testing';

const NOW = new Date(2026, 10, 29, 12, 0, 0); // plan day 3 when the plan started 2026-11-27

function setup(granted = true) {
  const app = createTestApp();
  const clock = { now: new Date(2026, 10, 27, 9, 0, 0) };
  const data = app.data;
  // start the plan on 2026-11-27 using the app's own clock
  jest.useFakeTimers({ now: clock.now });
  data.ensurePlan(quizAnswers);
  jest.setSystemTime(NOW);
  const phone = fakePhone({ granted });
  return {
    ...app,
    phone,
    run: (scope: 'today' | 'range', apps = ['instagram'] as const) =>
      syncUsage({ client: phone.client, data, apps: [...apps], now: () => new Date() }, scope),
  };
}
afterEach(() => jest.useRealTimers());

describe('datesBetween', () => {
  it('lists dates inclusive, and nothing when reversed', () => {
    expect(datesBetween('2026-11-27', '2026-11-29')).toEqual([
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
    ]);
    expect(datesBetween('2026-11-27', '2026-11-27')).toEqual(['2026-11-27']);
    expect(datesBetween('2026-11-29', '2026-11-27')).toEqual([]);
  });
});

describe('syncUsage', () => {
  it('range: reads every plan day so far and stores totals and per-app rows', async () => {
    const t = setup();
    t.phone.state.days = {
      '2026-11-27': day('2026-11-27', 5, { 'com.instagram.android': 1 }),
      '2026-11-28': day('2026-11-28', 4, { 'com.instagram.android': 2 }),
      '2026-11-29': day('2026-11-29', 2, {}),
    };
    expect(await t.run('range')).toBe(true);

    expect(t.phone.readDays).toHaveBeenCalledWith(
      ['2026-11-27', '2026-11-28', '2026-11-29'],
      ['com.instagram.android'],
    );
    const snapshot = t.data.store.get();
    expect(snapshot.usage.map((r) => [r.localDate, r.ms / 3_600_000, r.source])).toEqual([
      ['2026-11-27', 5, 'tracked'],
      ['2026-11-28', 4, 'tracked'],
      ['2026-11-29', 2, 'tracked'],
    ]);
    expect(snapshot.appUsage).toHaveLength(2);
  });

  it('today: reads only today', async () => {
    const t = setup();
    t.phone.state.days = { '2026-11-29': day('2026-11-29', 1.5) };
    await t.run('today');
    expect(t.phone.readDays).toHaveBeenCalledWith(['2026-11-29'], ['com.instagram.android']);
    expect(t.data.store.get().usage).toHaveLength(1);
  });

  it('never reads further back than Android remembers', async () => {
    const t = setup();
    jest.setSystemTime(new Date(2026, 11, 20, 12)); // day 24
    await t.run('range');
    const dates = t.phone.readDays.mock.calls[0][0] as string[];
    expect(dates).toHaveLength(HISTORY_DAYS);
    expect(dates[dates.length - 1]).toBe('2026-12-20');
  });

  it('a tracked reading replaces a manual check-in for that day', async () => {
    const t = setup();
    t.data.saveCheckin('2026-11-28', 6);
    t.phone.state.days = { '2026-11-28': day('2026-11-28', 3.5) };
    await t.run('range');
    const manual = t.data.store.get().usage.find((r) => r.source === 'manual');
    expect(manual?.ms).toBe(6 * 3_600_000); // kept underneath
    expect(t.data.store.get().usage.find((r) => r.source === 'tracked')?.ms).toBe(3.5 * 3_600_000);
  });

  it('an empty reading does not store anything', async () => {
    const t = setup();
    await t.run('range');
    expect(t.data.store.get().usage).toEqual([]);
  });

  it('does nothing and says so when access is missing', async () => {
    const t = setup(false);
    expect(await t.run('range')).toBe(false);
    expect(t.phone.readDays).not.toHaveBeenCalled();
  });

  it('does nothing before the plan has started', async () => {
    const app = createTestApp();
    const phone = fakePhone({ granted: true });
    expect(await syncUsage({ client: phone.client, data: app.data, apps: [] }, 'range')).toBe(true);
    expect(phone.readDays).not.toHaveBeenCalled();
  });

  it('survives the phone failing mid-read', async () => {
    const t = setup();
    t.phone.readDays.mockRejectedValueOnce(new Error('revoked'));
    expect(await t.run('range')).toBe(false);
    expect(t.data.store.get().usage).toEqual([]);
  });

  it('does nothing where tracking is not available', async () => {
    const t = setup();
    t.phone.state.available = false;
    expect(await t.run('range')).toBe(true);
    expect(t.phone.readDays).not.toHaveBeenCalled();
  });
});
