import type { AppSnapshot } from '../data/appData';
import { PROFILE_DEFAULTS } from './answers';
import { createPlanState } from './planState';
import { buildTodayModel } from './today';

const plan = createPlanState(
  { ...PROFILE_DEFAULTS, dailyHours: 6, commitment: 'serious', timeBack: ['reading'] },
  '2026-11-27',
);
const empty: AppSnapshot = {
  plan,
  completions: [],
  urges: [],
  usage: [],
  appUsage: [],
  handledMilestones: [],
  welcomed: true,
};
const HOUR = 3_600_000;
const total = (localDate: string, hours: number) => ({
  localDate,
  packageName: '',
  ms: hours * HOUR,
  source: 'manual' as const,
});

describe('buildTodayModel', () => {
  it('is null before the plan has started', () => {
    expect(buildTodayModel({ ...empty, plan: null }, '2026-11-27')).toBeNull();
  });

  it('day 1: the first task, no data, nothing done', () => {
    const m = buildTodayModel(empty, '2026-11-27')!;
    expect(m).toMatchObject({
      planDay: 1,
      planComplete: false,
      taskDone: false,
      usedHours: null,
      score: null,
      minutesSavedToday: null,
      hoursWon: 0,
      canLogYesterday: false,
      milestone: null,
    });
    expect(m.task?.day).toBe(1);
    expect(m.streak).toEqual({ current: 0, longest: 0, completedToday: false });
  });

  it('scores today from a check-in against the day target', () => {
    const m = buildTodayModel({ ...empty, usage: [total('2026-11-27', 4)] }, '2026-11-27')!;
    expect(m.usedHours).toBe(4);
    expect(m.targetHours).toBeCloseTo(5.92);
    expect(m.score).toBe(100);
    expect(m.minutesSavedToday).toBe(120);
  });

  it('a heavy day scores lower and saves nothing', () => {
    const m = buildTodayModel({ ...empty, usage: [total('2026-11-27', 8)] }, '2026-11-27')!;
    expect(m.score).toBeLessThan(50);
    expect(m.minutesSavedToday).toBe(0);
  });

  it('knows when today’s task is done and counts the streak', () => {
    const snapshot: AppSnapshot = {
      ...empty,
      completions: [
        { planDay: 1, completedOn: '2026-11-27' },
        { planDay: 2, completedOn: '2026-11-28' },
        { planDay: 3, completedOn: '2026-11-29' },
      ],
    };
    const m = buildTodayModel(snapshot, '2026-11-29')!;
    expect(m.planDay).toBe(3);
    expect(m.taskDone).toBe(true);
    expect(m.streak).toEqual({ current: 3, longest: 3, completedToday: true });
  });

  it('adds up hours won back across days with data', () => {
    const snapshot: AppSnapshot = {
      ...empty,
      usage: [total('2026-11-27', 5), total('2026-11-28', 4.5), total('2026-11-29', 7)],
    };
    expect(buildTodayModel(snapshot, '2026-11-29')!.hoursWon).toBeCloseTo(2.5);
  });

  it('counts urges resisted today and in total', () => {
    const snapshot: AppSnapshot = {
      ...empty,
      urges: [
        { localDate: '2026-11-28', resisted: true, durationS: 60 },
        { localDate: '2026-11-29', resisted: true, durationS: 60 },
        { localDate: '2026-11-29', resisted: false, durationS: 10 },
      ],
    };
    const m = buildTodayModel(snapshot, '2026-11-29')!;
    expect(m).toMatchObject({ urgesResistedToday: 1, urgesResistedTotal: 2, urgesLoggedTotal: 3 });
  });

  it('offers the day-7 milestone from day 7, until it is handled', () => {
    expect(buildTodayModel(empty, '2026-12-02')!.milestone).toBeNull(); // day 6
    expect(buildTodayModel(empty, '2026-12-03')!.milestone).toBe(7);
    expect(
      buildTodayModel({ ...empty, handledMilestones: [7] }, '2026-12-03')!.milestone,
    ).toBeNull();
  });

  it('offers a check-in for yesterday only when it is missing and inside the plan', () => {
    expect(buildTodayModel(empty, '2026-11-28')!.canLogYesterday).toBe(true);
    expect(
      buildTodayModel({ ...empty, usage: [total('2026-11-27', 5)] }, '2026-11-28')!.canLogYesterday,
    ).toBe(false);
    expect(buildTodayModel(empty, '2026-11-27')!.canLogYesterday).toBe(false);
  });

  it('after day 30 the plan is complete: no task, final milestone offered', () => {
    const m = buildTodayModel(empty, '2026-12-27')!;
    expect(m).toMatchObject({ planComplete: true, planDay: 30, task: null, taskDone: false });
    expect(m.milestone).toBe(30);
    expect(m.canLogYesterday).toBe(false);
  });
});
