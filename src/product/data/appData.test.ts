import { createMemoryKv, migrate } from '@/core/storage';
import { createTestDb } from '@/core/storage/testing/nodeSqlite';

import { createAppData } from './appData';
import { migrations } from './schema';

const answers = { age: '25_34', screen_time: 6, commitment: 'serious', time_back: ['reading'] };

function setup(start = new Date(2026, 10, 27, 9, 0)) {
  const db = createTestDb();
  migrate(db, migrations);
  const kv = createMemoryKv();
  let current = start;
  const data = createAppData({ db, kv, now: () => current });
  return {
    data,
    db,
    kv,
    setNow: (d: Date) => {
      current = d;
    },
    reopen: () => createAppData({ db, kv, now: () => current }),
  };
}

describe('createAppData', () => {
  it('starts empty', () => {
    const { data } = setup();
    expect(data.store.get()).toEqual({
      plan: null,
      completions: [],
      urges: [],
      usage: [],
      appUsage: [],
      handledMilestones: [],
      welcomed: false,
    });
  });

  it('starts the plan today (day 1) from the quiz answers, once', () => {
    const { data, setNow } = setup();
    const plan = data.ensurePlan(answers);
    expect(plan).toMatchObject({
      startDate: '2026-11-27',
      baselineHours: 6,
      commitment: 'serious',
    });
    expect(plan.days).toHaveLength(30);

    setNow(new Date(2026, 11, 3, 9));
    expect(data.ensurePlan({ ...answers, screen_time: 9 })).toEqual(plan); // never restarted
    expect(data.store.get().plan?.startDate).toBe('2026-11-27');
  });

  it('keeps the plan across an app restart', () => {
    const { data, reopen } = setup();
    data.ensurePlan(answers);
    const reopened = reopen();
    expect(reopened.store.get().plan?.startDate).toBe('2026-11-27');
    expect(reopened.store.get().plan?.days[0].title).toBe(data.store.get().plan?.days[0].title);
  });

  it('records a completed task on the date it was done, and is idempotent', () => {
    const { data, setNow } = setup();
    data.ensurePlan(answers);
    data.completeTask(1);
    setNow(new Date(2026, 10, 28, 23, 59));
    data.completeTask(1);
    data.completeTask(2);
    expect(data.store.get().completions).toEqual([
      { planDay: 1, completedOn: '2026-11-27' },
      { planDay: 2, completedOn: '2026-11-28' },
    ]);
  });

  it('logs urges against today', () => {
    const { data } = setup();
    data.logUrge({ resisted: true, durationS: 60 });
    data.logUrge({ resisted: false, durationS: 20 });
    expect(data.store.get().urges).toEqual([
      { localDate: '2026-11-27', resisted: true, durationS: 60 },
      { localDate: '2026-11-27', resisted: false, durationS: 20 },
    ]);
  });

  it('saves a check-in in hours and replaces it when saved again', () => {
    const { data } = setup();
    data.saveCheckin('2026-11-26', 4.5);
    data.saveCheckin('2026-11-26', 4);
    expect(data.store.get().usage).toEqual([
      { localDate: '2026-11-26', packageName: '', ms: 4 * 3_600_000, source: 'manual' },
    ]);
  });

  it('remembers handled milestones, once each', () => {
    const { data, reopen } = setup();
    data.markMilestoneHandled(7);
    data.markMilestoneHandled(7);
    data.markMilestoneHandled(14);
    const sorted = (n: number[]) => [...n].sort((a, b) => a - b);
    expect(sorted(data.store.get().handledMilestones)).toEqual([7, 14]);
    expect(sorted(reopen().store.get().handledMilestones)).toEqual([7, 14]);
  });

  it('remembers the welcome screen across launches and plan resets', () => {
    const { data, reopen } = setup();
    data.markWelcomed();
    data.resetPlan();
    expect(data.store.get().welcomed).toBe(true);
    expect(reopen().store.get().welcomed).toBe(true);
    data.deleteAll();
    expect(data.store.get().welcomed).toBe(false);
  });

  it('notifies subscribers when data changes', () => {
    const { data } = setup();
    const seen = jest.fn();
    data.store.subscribe(seen);
    data.logUrge({ resisted: true, durationS: 60 });
    expect(seen).toHaveBeenCalledTimes(1);
  });

  it('reset plan removes the plan and all history', () => {
    const { data } = setup();
    data.ensurePlan(answers);
    data.completeTask(1);
    data.logUrge({ resisted: true, durationS: 60 });
    data.saveCheckin('2026-11-27', 3);
    data.markMilestoneHandled(7);
    data.resetPlan();
    expect(data.store.get()).toEqual({
      plan: null,
      completions: [],
      urges: [],
      usage: [],
      appUsage: [],
      handledMilestones: [],
      welcomed: false,
    });
  });

  it('ignores a corrupt stored plan instead of crashing', () => {
    const { kv } = setup();
    kv.set('plan:v1', '{broken');
    const db = createTestDb();
    migrate(db, migrations);
    expect(createAppData({ db, kv }).store.get().plan).toBeNull();
  });
});
