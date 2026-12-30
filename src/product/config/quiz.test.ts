import { validateOnboardingConfig } from '@/core/config';

import { customSteps } from '../features/onboarding/customSteps';
import { onboardingVisuals } from '../features/onboarding/visuals';
import {
  APPS,
  COMMITMENTS,
  FEELINGS,
  GOALS,
  PAST_ATTEMPTS,
  SCROLL_WINDOWS,
  STEP,
  TIME_BACK,
} from './ids';
import { AGE_MIDPOINTS, GOAL_EQUIVALENTS, COMMITMENT_REDUCTION, PLAN_DAYS } from './calc';
import { APP_NAMES, planSlots, TIME_BACK_STEPS } from './planTasks';
import { hookCopy } from './onboardingCopy';
import { quizConfig } from './quiz';

const optionIds = (stepId: string): string[] => {
  const step = quizConfig.steps[stepId];
  if (step.type === 'single' || step.type === 'multi') return step.options.map((o) => o.id);
  if (step.type === 'scale') return step.points.map((o) => o.id);
  throw new Error(`step ${stepId} has no options`);
};

describe('quiz config', () => {
  it('passes the core config validator', () => {
    expect(validateOnboardingConfig(quizConfig)).toEqual([]);
  });

  const flow = quizConfig.flows.control;
  const before = (...ids: string[]) =>
    ids.every((id, i) => i === 0 || flow.indexOf(ids[i - 1]) < flow.indexOf(id));

  it('runs hook → … → notifications and has every step in the flow', () => {
    expect(flow).toHaveLength(18);
    expect(flow[0]).toBe(STEP.hook);
    expect(flow[flow.length - 1]).toBe(STEP.notifications);
    expect([...flow].sort()).toEqual(Object.keys(quizConfig.steps).sort());
  });

  it('asks exactly the number of questions the first screen promises', () => {
    const questions = flow.filter((id) =>
      ['single', 'multi', 'scale', 'slider'].includes(quizConfig.steps[id].type),
    );
    expect(hookCopy.body).toContain(`${questions.length} quick questions`);
  });

  it('shows the cost, then the win, then the plan, then the promise, with nothing in between', () => {
    const start = flow.indexOf(STEP.analyzing);
    expect(flow.slice(start)).toEqual([
      STEP.analyzing,
      STEP.result,
      STEP.winBack,
      STEP.planPreview,
      STEP.pledge,
      STEP.notifications,
    ]);
  });

  it('asks before it answers: each story follows the question it refers to', () => {
    expect(before(STEP.apps, STEP.storyFeed, STEP.feeling)).toBe(true);
    expect(before(STEP.pastAttempts, STEP.storyPlan, STEP.goal)).toBe(true);
    expect(before(STEP.commitment, STEP.pledge)).toBe(true);
  });

  it('gives every question a progress segment and hides the bar on the moments', () => {
    for (const id of flow) {
      const step = quizConfig.steps[id];
      const isQuestion = ['single', 'multi', 'scale', 'slider'].includes(step.type);
      expect({ id, phase: !!step.phase }).toEqual({ id, phase: isQuestion });
    }
  });

  it('has a picture for every visual', () => {
    for (const step of Object.values(quizConfig.steps)) {
      if ('visual' in step && step.visual) expect(onboardingVisuals[step.visual]).toBeDefined();
    }
  });

  it('has a renderer for every custom step', () => {
    for (const step of Object.values(quizConfig.steps)) {
      if (step.type === 'custom') expect(customSteps[step.component]).toBeDefined();
    }
  });

  it('keeps option ids in sync with the typed id lists', () => {
    expect(optionIds(STEP.age)).toEqual([
      'under_18',
      '18_24',
      '25_34',
      '35_44',
      '45_54',
      '55_64',
      '65_plus',
    ]);
    expect(optionIds(STEP.scrollWindows)).toEqual([...SCROLL_WINDOWS]);
    expect(optionIds(STEP.apps)).toEqual([...APPS]);
    expect(optionIds(STEP.feeling)).toEqual([...FEELINGS]);
    expect(optionIds(STEP.timeBack)).toEqual([...TIME_BACK]);
    expect(optionIds(STEP.goal)).toEqual([...GOALS]);
    expect(optionIds(STEP.pastAttempts)).toEqual([...PAST_ATTEMPTS]);
    expect(optionIds(STEP.commitment)).toEqual([...COMMITMENTS]);
  });

  it('gates under-18 users and nobody else', () => {
    const age = quizConfig.steps[STEP.age];
    if (age.type !== 'single') throw new Error('age must be single-select');
    expect(age.options.filter((o) => o.endsFlow).map((o) => o.id)).toEqual(['under_18']);
  });

  it('keeps the slider at 1–12 hours and buckets its analytics', () => {
    const slider = quizConfig.steps[STEP.screenTime];
    if (slider.type !== 'slider') throw new Error('screen_time must be a slider');
    expect([slider.min, slider.max, slider.maxLabel]).toEqual([1, 12, '12+']);
    expect(slider.analyticsBucketSize).toBeGreaterThan(1);
  });

  it('shows the analysing screen for 3–5 seconds', () => {
    const step = quizConfig.steps[STEP.analyzing];
    if (step.type !== 'analyzing') throw new Error('analyzing step expected');
    expect(step.durationMs).toBeGreaterThanOrEqual(3000);
    expect(step.durationMs).toBeLessThanOrEqual(5000);
  });
});

describe('calc and plan config', () => {
  it('has an equivalent for every time-back choice, with units reachable at 1 h/day', () => {
    for (const id of TIME_BACK) {
      expect(GOAL_EQUIVALENTS[id].hoursPerUnit).toBeGreaterThan(0);
      expect(GOAL_EQUIVALENTS[id].hoursPerUnit).toBeLessThanOrEqual(365);
      expect(TIME_BACK_STEPS[id]).toBeTruthy();
    }
  });

  it('covers every app and commitment level', () => {
    for (const id of APPS) expect(APP_NAMES[id]).toBeTruthy();
    for (const id of COMMITMENTS) expect(COMMITMENT_REDUCTION[id]).toBeGreaterThan(0);
    expect(Object.keys(AGE_MIDPOINTS)).toHaveLength(6);
  });

  it('defines exactly 30 days, in order, with unique task ids', () => {
    expect(planSlots).toHaveLength(PLAN_DAYS);
    expect(planSlots.map((s) => s.day)).toEqual(Array.from({ length: PLAN_DAYS }, (_, i) => i + 1));
    const ids = planSlots.flatMap((s) => s.options.map((o) => o.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const slot of planSlots) {
      expect(slot.options.length).toBeGreaterThan(0);
      for (const option of slot.options) expect([1, 2, 3]).toContain(option.difficulty);
    }
  });
});
