import type { DayUsage } from '@modules/usage-stats';

import { createUsageClient } from './client';

const midnight = (y: number, m: number, d: number) => new Date(y, m, d).getTime();

describe('createUsageClient', () => {
  it('is unavailable without the native module (iOS, web, or a build without it)', async () => {
    const client = createUsageClient(null);
    expect(client.isAvailable).toBe(false);
    expect(client.hasAccess()).toBe(false);
    expect(await client.readDays(['2026-11-27'], [])).toEqual([]);
    expect(() => client.openAccessSettings()).not.toThrow();
  });

  it('passes the permission calls through', () => {
    const native = {
      hasAccess: jest.fn(() => true),
      openAccessSettings: jest.fn(),
      getDailyUsage: jest.fn(),
    };
    const client = createUsageClient(native);
    expect(client.isAvailable).toBe(true);
    expect(client.hasAccess()).toBe(true);
    client.openAccessSettings();
    expect(native.openAccessSettings).toHaveBeenCalled();
  });

  it('asks for local-midnight boundaries and lines the answers up with the dates', async () => {
    const getDailyUsage = jest.fn(async (): Promise<DayUsage[]> => [
      { dayStartMs: 0, totalMs: 3_600_000, perPackageMs: { a: 1000 } },
      { dayStartMs: 1, totalMs: 7_200_000, perPackageMs: {} },
    ]);
    const client = createUsageClient({
      hasAccess: () => true,
      openAccessSettings: () => {},
      getDailyUsage,
    });

    const days = await client.readDays(['2026-11-27', '2026-11-28'], ['a', 'b']);
    expect(getDailyUsage).toHaveBeenCalledWith(
      [midnight(2026, 10, 27), midnight(2026, 10, 28), midnight(2026, 10, 29)],
      ['a', 'b'],
    );
    expect(days).toEqual([
      { date: '2026-11-27', totalMs: 3_600_000, perPackageMs: { a: 1000 } },
      { date: '2026-11-28', totalMs: 7_200_000, perPackageMs: {} },
    ]);
  });

  it('fills missing days with zeros instead of crashing', async () => {
    const client = createUsageClient({
      hasAccess: () => true,
      openAccessSettings: () => {},
      getDailyUsage: async () => [],
    });
    expect(await client.readDays(['2026-11-27'], [])).toEqual([
      { date: '2026-11-27', totalMs: 0, perPackageMs: {} },
    ]);
  });

  it('reads nothing for no dates', async () => {
    const getDailyUsage = jest.fn();
    const client = createUsageClient({
      hasAccess: () => true,
      openAccessSettings: () => {},
      getDailyUsage,
    });
    expect(await client.readDays([], [])).toEqual([]);
    expect(getDailyUsage).not.toHaveBeenCalled();
  });
});
