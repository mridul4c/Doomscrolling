import { createMemoryKv, migrate } from '@/core/storage';
import { createTestDb } from '@/core/storage/testing/nodeSqlite';

import { createAppData } from './appData';
import { deleteAllData } from './deleteAll';
import { migrations } from './schema';
import { quizAnswers } from '../testing/appTestUtils';

function setup() {
  const db = createTestDb();
  migrate(db, migrations);
  const kv = createMemoryKv({
    'onboarding:v1': '{}',
    'usage:declined': '1',
    'experiment:x': 'a',
    'reminders:prefs': '{}',
  });
  const data = createAppData({ db, kv, now: () => new Date(2026, 10, 27, 9) });
  data.ensurePlan(quizAnswers);
  data.completeTask(1);
  data.saveCheckin('2026-11-27', 5);
  data.logUrge({ resisted: true, durationS: 60 });
  data.markMilestoneHandled(7);
  return { db, kv, data };
}

describe('appData.deleteAll', () => {
  it('empties the database and every stored key', () => {
    const { data, kv } = setup();
    data.deleteAll();
    expect(data.store.get()).toEqual({
      plan: null,
      completions: [],
      urges: [],
      usage: [],
      appUsage: [],
      handledMilestones: [],
      welcomed: false,
    });
    for (const key of [
      'onboarding:v1',
      'usage:declined',
      'experiment:x',
      'reminders:prefs',
      'plan:v1',
    ]) {
      expect(kv.get(key)).toBeNull();
    }
  });
});

describe('deleteAllData', () => {
  it('cancels reminders, wipes data, resets in-memory state, then drops the analytics identity', async () => {
    const { data } = setup();
    const order: string[] = [];
    await deleteAllData({
      data: { ...data, deleteAll: () => (order.push('data'), data.deleteAll()) },
      resetOnboarding: () => void order.push('onboarding'),
      resetUsage: () => void order.push('usage'),
      resetAnalyticsConsent: () => void order.push('consent'),
      resetReminders: async () => void order.push('reminders'),
      track: (name) => void order.push(`track:${name}`),
      resetAnalytics: () => void order.push('analytics'),
    });
    expect(order).toEqual([
      'track:data_deleted',
      'reminders',
      'data',
      'onboarding',
      'usage',
      'consent',
      'analytics',
    ]);
    expect(data.store.get().plan).toBeNull();
  });

  it('stops before deleting anything if cancelling reminders fails (so the user can retry)', async () => {
    const { data } = setup();
    await expect(
      deleteAllData({
        data,
        resetOnboarding: jest.fn(),
        resetUsage: jest.fn(),
        resetAnalyticsConsent: jest.fn(),
        resetReminders: async () => {
          throw new Error('x');
        },
        track: jest.fn(),
        resetAnalytics: jest.fn(),
      }),
    ).rejects.toThrow('x');
    expect(data.store.get().plan).not.toBeNull();
  });
});
