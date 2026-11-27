import { PROFILE_DEFAULTS, type QuizProfile } from './answers';
import { createPlanState, dayStatuses, planPosition, targetHoursForDay } from './planState';

const profile = (overrides: Partial<QuizProfile> = {}): QuizProfile => ({
  ...PROFILE_DEFAULTS,
  dailyHours: 6,
  commitment: 'serious',
  timeBack: ['reading'],
  ...overrides,
});

describe('createPlanState', () => {
  it('fixes the baseline, targets, redirect step and a 30-day snapshot at the start', () => {
    const plan = createPlanState(profile(), '2026-11-27');
    expect(plan).toMatchObject({
      version: 1,
      startDate: '2026-11-27',
      baselineHours: 6,
      commitment: 'serious',
      redirectStep: '10 pages of a book',
    });
    expect(plan.dayThirtyHours).toBeCloseTo(3.6);
    expect(plan.days).toHaveLength(30);
    expect(plan.days[0].day).toBe(1);
  });

  it('falls back to a generic redirect when nothing was chosen', () => {
    expect(createPlanState(profile({ timeBack: [] }), '2026-11-27').redirectStep).toBe(
      'a 10-minute walk',
    );
  });

  it('survives a JSON round trip (it is stored as JSON)', () => {
    const plan = createPlanState(profile(), '2026-11-27');
    expect(JSON.parse(JSON.stringify(plan))).toEqual(plan);
  });
});

describe('planPosition', () => {
  it('day 1 is the start date; day N is the Nth calendar day', () => {
    expect(planPosition('2026-11-27', '2026-11-27')).toEqual({ status: 'active', day: 1 });
    expect(planPosition('2026-11-27', '2026-11-28')).toEqual({ status: 'active', day: 2 });
    expect(planPosition('2026-11-27', '2026-12-26')).toEqual({ status: 'active', day: 30 });
  });

  it('is complete after day 30', () => {
    expect(planPosition('2026-11-27', '2026-12-27')).toEqual({ status: 'complete', day: 30 });
    expect(planPosition('2026-11-27', '2027-06-01').status).toBe('complete');
  });

  it('never goes before day 1 if the clock is set back', () => {
    expect(planPosition('2026-11-27', '2026-11-20')).toEqual({ status: 'active', day: 1 });
  });
});

describe('targetHoursForDay', () => {
  const plan = createPlanState(profile(), '2026-11-27');

  it('glides from just under the baseline on day 1 to the day-30 target', () => {
    expect(targetHoursForDay(plan, 1)).toBeCloseTo(5.92);
    expect(targetHoursForDay(plan, 15)).toBeCloseTo(4.8);
    expect(targetHoursForDay(plan, 30)).toBeCloseTo(3.6);
  });

  it('clamps out-of-range days', () => {
    expect(targetHoursForDay(plan, 99)).toBeCloseTo(3.6);
    expect(targetHoursForDay(plan, -3)).toBeCloseTo(6);
  });
});

describe('dayStatuses', () => {
  it('marks done, today, missed and locked days', () => {
    const statuses = dayStatuses({ status: 'active', day: 4 }, new Set([1, 3]));
    const by = Object.fromEntries(statuses.map((s) => [s.day, s.status]));
    expect(by).toMatchObject({
      1: 'done',
      2: 'missed',
      3: 'done',
      4: 'today',
      5: 'locked',
      30: 'locked',
    });
    expect(statuses).toHaveLength(30);
  });

  it('shows today as done once it is completed', () => {
    const by = Object.fromEntries(
      dayStatuses({ status: 'active', day: 4 }, new Set([4])).map((s) => [s.day, s.status]),
    );
    expect(by[4]).toBe('done');
  });

  it('has no locked or today days once the plan is complete', () => {
    const statuses = dayStatuses({ status: 'complete', day: 30 }, new Set([1, 2]));
    expect(statuses.some((s) => s.status === 'locked' || s.status === 'today')).toBe(false);
    expect(statuses.filter((s) => s.status === 'done')).toHaveLength(2);
  });
});
