import { createPlanState } from './planState';
import { parseQuizProfile } from './answers';
import { planReminders } from './reminders';
import { quizAnswers } from '../testing/appTestUtils';

// Runs once per time zone (see scripts/test-tz.mjs). Reminders are at the user's local wall-clock
// time, so a clock change must not shift them.
const plan = (start: string) => createPlanState(parseQuizProfile(quizAnswers), start);
const prefs = { enabled: true, morning: { hour: 8, minute: 0 }, evening: { hour: 20, minute: 30 } };

const week = (start: string, now: Date) =>
  planReminders({
    now,
    today: start,
    plan: plan(start),
    prefs,
    taskDoneToday: false,
    usageKnownToday: false,
    trial: { status: 'none', expiresAt: null, willRenew: null },
  });

describe(`reminders in ${process.env.TZ}`, () => {
  it('keep their local time across a clock change', () => {
    const start =
      process.env.TZ === 'America/New_York'
        ? '2026-03-05' // clocks go forward on 8 March
        : process.env.TZ === 'Australia/Sydney'
          ? '2026-10-01' // forward on 4 October
          : process.env.TZ === 'Europe/London'
            ? '2026-03-26' // forward on 29 March
            : '2026-03-05';
    const [y, m, d] = start.split('-').map(Number);
    const out = week(start, new Date(y, m - 1, d, 6, 0));
    expect(out).toHaveLength(14);
    for (const r of out) {
      const isMorning = r.id.startsWith('daily:');
      expect([r.at.getHours(), r.at.getMinutes()]).toEqual(isMorning ? [8, 0] : [20, 30]);
    }
  });

  it('are 23 to 25 hours apart (the clock-change day is the odd one out)', () => {
    const start = process.env.TZ === 'Australia/Sydney' ? '2026-10-01' : '2026-03-05';
    const [y, m, d] = start.split('-').map(Number);
    const mornings = week(start, new Date(y, m - 1, d, 6, 0)).filter((r) =>
      r.id.startsWith('daily:'),
    );
    const gaps = mornings
      .slice(1)
      .map((r, i) => (r.at.getTime() - mornings[i].at.getTime()) / 3_600_000);
    expect(gaps.every((g) => g >= 23 && g <= 25)).toBe(true);
  });
});
