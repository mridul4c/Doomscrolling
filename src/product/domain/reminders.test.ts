import { addDays, toLocalDate } from '@/core/time';

import { buildPlan } from './plan';
import {
  dailyReminderId,
  eveningReminderId,
  planReminders,
  TRIAL_REMINDER_ID,
  type ReminderPlanInput,
} from './reminders';
import { createPlanState } from './planState';
import { parseQuizProfile } from './answers';
import { quizAnswers } from '../testing/appTestUtils';

const HOUR = 3_600_000;
const START = '2026-11-27';
const plan = createPlanState(parseQuizProfile(quizAnswers), START);

const base = (over: Partial<ReminderPlanInput> = {}): ReminderPlanInput => ({
  now: new Date(2026, 10, 27, 6, 0), // day 1, before the morning reminder
  today: START,
  plan,
  prefs: { enabled: true, morning: { hour: 8, minute: 0 }, evening: { hour: 20, minute: 30 } },
  taskDoneToday: false,
  usageKnownToday: false,
  trial: { status: 'none', expiresAt: null, willRenew: null },
  ...over,
});

const ids = (input: ReminderPlanInput) => planReminders(input).map((r) => r.id);

describe('planReminders: daily reminders', () => {
  it('schedules a morning and an evening reminder for the next 7 days, soonest first', () => {
    const out = planReminders(base());
    expect(out).toHaveLength(14);
    expect(out[0].id).toBe(dailyReminderId('2026-11-27'));
    expect(out[1].id).toBe(eveningReminderId('2026-11-27'));
    expect(out[13].id).toBe(eveningReminderId('2026-12-03'));
    expect(out.map((r) => r.at.getTime())).toEqual(
      [...out.map((r) => r.at.getTime())].sort((a, b) => a - b),
    );
  });

  it("puts the day's task in the morning title, at the chosen local time", () => {
    const [first] = planReminders(base());
    expect(first.title).toBe(`Day 1: ${plan.days[0].title}`);
    expect([first.at.getHours(), first.at.getMinutes()]).toEqual([8, 0]);
    expect(first.data).toEqual({ kind: 'daily', day: 1 });
    expect(first.channelId).toBe('default');
  });

  it('uses the evening time and a fixed check-in message', () => {
    const evening = planReminders(base()).find((r) => r.id === eveningReminderId('2026-11-28'))!;
    expect([evening.at.getHours(), evening.at.getMinutes()]).toEqual([20, 30]);
    expect(evening.title).toBe('Evening check-in');
    expect(evening.data).toEqual({ kind: 'evening', day: 2 });
  });

  it('is at most two a day', () => {
    const perDay = new Map<string, number>();
    for (const r of planReminders(base())) {
      const key = toLocalDate(r.at);
      perDay.set(key, (perDay.get(key) ?? 0) + 1);
    }
    expect(Math.max(...perDay.values())).toBe(2);
  });

  it('skips a time that has already passed today', () => {
    expect(ids(base({ now: new Date(2026, 10, 27, 9, 0) }))[0]).toBe(
      eveningReminderId('2026-11-27'),
    );
    expect(ids(base({ now: new Date(2026, 10, 27, 21, 0) }))[0]).toBe(
      dailyReminderId('2026-11-28'),
    );
  });

  it('skips one that is about to be due (less than a minute away)', () => {
    expect(ids(base({ now: new Date(2026, 10, 27, 7, 59, 30) }))[0]).toBe(
      eveningReminderId('2026-11-27'),
    );
  });

  it("drops today's morning reminder once the task is done, but keeps the evening until the day is logged", () => {
    expect(ids(base({ taskDoneToday: true }))[0]).toBe(eveningReminderId('2026-11-27'));
    expect(ids(base({ taskDoneToday: true, usageKnownToday: false }))).toContain(
      eveningReminderId('2026-11-27'),
    );
    expect(ids(base({ taskDoneToday: true, usageKnownToday: true }))).not.toContain(
      eveningReminderId('2026-11-27'),
    );
    expect(ids(base({ taskDoneToday: false, usageKnownToday: true }))).toContain(
      eveningReminderId('2026-11-27'),
    );
  });

  it("never drops other days' reminders because of today's progress", () => {
    const out = ids(base({ taskDoneToday: true, usageKnownToday: true }));
    expect(out).toContain(dailyReminderId('2026-11-28'));
    expect(out).toContain(eveningReminderId('2026-11-28'));
  });

  it('stops at day 30, and says nothing once the plan is over', () => {
    const near = base({ today: '2026-12-24', now: new Date(2026, 11, 24, 6, 0) }); // day 28
    expect(ids(near).filter((id) => id.startsWith('daily:'))).toEqual([
      'daily:2026-12-24',
      'daily:2026-12-25',
      'daily:2026-12-26', // day 30
    ]);
    const over = base({ today: '2026-12-27', now: new Date(2026, 11, 27, 6, 0) }); // day 31
    expect(planReminders(over)).toEqual([]);
  });

  it('plans nothing before a plan exists, or when reminders are off', () => {
    expect(planReminders(base({ plan: null }))).toEqual([]);
    expect(planReminders(base({ prefs: { ...base().prefs, enabled: false } }))).toEqual([]);
  });

  it('honours the time the user picked', () => {
    const out = planReminders(
      base({
        prefs: {
          enabled: true,
          morning: { hour: 7, minute: 30 },
          evening: { hour: 21, minute: 0 },
        },
      }),
    );
    expect([out[0].at.getHours(), out[0].at.getMinutes()]).toEqual([7, 30]);
    expect([out[1].at.getHours(), out[1].at.getMinutes()]).toEqual([21, 0]);
  });

  it('gives every notification a unique id', () => {
    const all = ids(base());
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('planReminders: free-trial reminder', () => {
  const now = new Date(2026, 10, 27, 12, 0);
  const trial = (expiresAt: Date | null, willRenew: boolean | null = true) => ({
    status: 'trial' as const,
    expiresAt,
    willRenew,
  });

  it('is one notification, 24 hours before the trial ends, on its own channel', () => {
    const ends = new Date(now.getTime() + 3 * 24 * HOUR);
    const out = planReminders(base({ now, trial: trial(ends) })).find(
      (r) => r.id === TRIAL_REMINDER_ID,
    )!;
    expect(out.at.getTime()).toBe(ends.getTime() - 24 * HOUR);
    expect(out.channelId).toBe('subscription');
    expect(out.data).toEqual({ kind: 'trial' });
    expect(out.title).toMatch(/trial ends tomorrow/i);
  });

  it('is skipped when the user already cancelled (nothing will be charged)', () => {
    const ends = new Date(now.getTime() + 3 * 24 * HOUR);
    expect(ids(base({ now, trial: trial(ends, false) }))).not.toContain(TRIAL_REMINDER_ID);
  });

  it('is skipped when less than a day is left, or the end is unknown', () => {
    expect(ids(base({ now, trial: trial(new Date(now.getTime() + 20 * HOUR)) }))).not.toContain(
      TRIAL_REMINDER_ID,
    );
    expect(ids(base({ now, trial: trial(null) }))).not.toContain(TRIAL_REMINDER_ID);
  });

  it('only applies to trials', () => {
    const ends = new Date(now.getTime() + 3 * 24 * HOUR);
    for (const status of ['active', 'grace', 'none', 'expired'] as const) {
      expect(ids(base({ now, trial: { status, expiresAt: ends, willRenew: true } }))).not.toContain(
        TRIAL_REMINDER_ID,
      );
    }
  });

  it('is still sent when daily reminders are off (it is a billing heads-up)', () => {
    const ends = new Date(now.getTime() + 3 * 24 * HOUR);
    const out = ids(base({ now, prefs: { ...base().prefs, enabled: false }, trial: trial(ends) }));
    expect(out).toEqual([TRIAL_REMINDER_ID]);
  });

  it('sorts into the daily reminders by time', () => {
    const ends = new Date(now.getTime() + 2 * 24 * HOUR); // reminder at noon tomorrow
    const out = planReminders(base({ now, trial: trial(ends) }));
    const at = out.map((r) => r.at.getTime());
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
});

describe('planReminders: waiting to start', () => {
  const finished = new Date(2026, 10, 27, 22, 15);
  const waiting = { since: finished, firstTask: 'Turn off notifications for Instagram' };
  const at = (now: Date, over: Partial<ReminderPlanInput> = {}) =>
    planReminders(base({ plan: null, now, waiting, ...over }));

  it('is two quiet reminders, the next evening and two days later, then nothing', () => {
    const out = at(finished);
    expect(out.map((r) => [r.id, toLocalDate(r.at), r.at.getHours()])).toEqual([
      ['start:1', '2026-11-28', 19],
      ['start:3', '2026-11-30', 19],
    ]);
    expect(at(new Date(2026, 11, 5))).toEqual([]);
  });

  it('counts from finishing the quiz, so reopening the paywall does not push them back', () => {
    expect(at(new Date(2026, 10, 29, 9)).map((r) => r.id)).toEqual(['start:3']);
  });

  it('shows their own first task and no discount or pressure', () => {
    const [first] = at(finished);
    expect(first.body).toContain('Turn off notifications for Instagram');
    expect(`${first.title} ${first.body}`).not.toMatch(
      /%|off your|last chance|hurry|expires|offer/i,
    );
  });

  it('respects reminders being off, and stops once the user has started', () => {
    expect(at(finished, { prefs: { ...base().prefs, enabled: false } })).toEqual([]);
    expect(ids(base())).not.toContain('start:1');
  });
});

describe('plan fixture', () => {
  it('has 30 days to remind about', () => {
    expect(buildPlan(parseQuizProfile(quizAnswers))).toHaveLength(30);
    expect(addDays(START, 29)).toBe('2026-12-26');
  });
});
