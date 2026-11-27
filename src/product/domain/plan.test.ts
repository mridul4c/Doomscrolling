import type { Answers } from '@/core/onboarding';

import { planSlots } from '../config/planTasks';
import { PROFILE_DEFAULTS, parseQuizProfile, type QuizProfile } from './answers';
import { buildPlan, pickTask } from './plan';

const profile = (overrides: Partial<QuizProfile> = {}): QuizProfile => ({
  ...PROFILE_DEFAULTS,
  ...overrides,
});

const taskOnDay = (day: number, p: QuizProfile) => buildPlan(p).find((d) => d.day === day)?.taskId;

describe('buildPlan', () => {
  it('produces 30 consecutive days with fully filled text', () => {
    const plan = buildPlan(profile({ apps: ['instagram'], timeBack: ['reading'] }));
    expect(plan.map((d) => d.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    for (const day of plan) {
      expect(day.title).not.toMatch(/[{}]/);
      expect(day.detail).not.toMatch(/[{}]/);
      expect(day.title.length).toBeGreaterThan(3);
    }
  });

  it('is deterministic for the same answers', () => {
    const answers: Answers = { age: '25_34', apps: ['x'], goal: 'focus', commitment: 'all_in' };
    expect(buildPlan(parseQuizProfile(answers))).toEqual(buildPlan(parseQuizProfile(answers)));
  });

  it('fills the app and time-back placeholders from the quiz', () => {
    const plan = buildPlan(profile({ apps: ['reddit', 'x'], timeBack: ['fitness'] }));
    expect(plan[0].title).toBe('Turn off notifications for Reddit');
    expect(plan[3].title).toBe('Swap one scroll session for a 10-minute walk or workout');
  });

  it('uses friendly fallbacks when nothing was picked', () => {
    const plan = buildPlan(profile());
    expect(plan[0].title).toBe('Turn off notifications for your most-used app');
    expect(plan[3].title).toContain('a 10-minute walk');
  });
});

describe('personalisation', () => {
  it('prefers tagged variants that match the answers', () => {
    expect(taskOnDay(2, profile({ scrollWindows: ['morning_bed'] }))).toBe('d2_charge_across_room');
    expect(taskOnDay(2, profile())).toBe('d2_wake_15');
    expect(taskOnDay(9, profile({ goal: 'sleep_better' }))).toBe('d9_screens_off');
    expect(taskOnDay(1, profile({ goal: 'focus' }))).toBe('d1_notifications_all');
    expect(taskOnDay(12, profile({ goal: 'focus', scrollWindows: ['work_breaks'] }))).toBe(
      'd12_work_break',
    );
    expect(taskOnDay(25, profile({ scrollWindows: ['late_night'] }))).toBe('d25_evening');
  });

  it('breaks ties by commitment: casual eases off, all-in stretches', () => {
    expect(taskOnDay(21, profile({ commitment: 'casual' }))).toBe('d21_one_hour');
    expect(taskOnDay(21, profile({ commitment: 'serious' }))).toBe('d21_one_hour');
    expect(taskOnDay(21, profile({ commitment: 'all_in' }))).toBe('d21_two_hours');
    expect(taskOnDay(24, profile({ commitment: 'all_in' }))).toBe('d24_errand_behind');
    expect(taskOnDay(24, profile({ commitment: 'casual' }))).toBe('d24_errand_bag');
  });

  it('only suggests uninstalling when the user picked a social app', () => {
    expect(taskOnDay(15, profile({ apps: ['instagram'] }))).toBe('d15_uninstall');
    expect(taskOnDay(15, profile({ apps: ['games'], commitment: 'casual' }))).toBe('d15_folder');
  });

  it('lets answer matches outrank commitment preference', () => {
    const slot = planSlots.find((s) => s.day === 15)!;
    expect(pickTask(slot, profile({ apps: ['reddit'], commitment: 'casual' })).id).toBe(
      'd15_uninstall',
    );
  });
});

describe('variant qualification', () => {
  it('ignores tagged variants whose tags do not match, whatever the commitment', () => {
    for (const commitment of ['casual', 'serious', 'all_in'] as const) {
      expect(taskOnDay(1, profile({ commitment }))).toBe('d1_notifications_app');
      expect(taskOnDay(2, profile({ commitment }))).toBe('d2_wake_15');
    }
  });

  it('still shows slots whose only option is tagged', () => {
    expect(taskOnDay(6, profile({ scrollWindows: ['morning_bed'] }))).toBe('d6_grayscale');
    expect(taskOnDay(22, profile({ apps: ['games'] }))).toBe('d22_two_slots');
  });
});
