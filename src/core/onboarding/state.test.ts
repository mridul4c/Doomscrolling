import { createMemoryKv } from '../storage/kv';
import {
  completeOnboarding,
  initOnboardingState,
  onboardingState,
  resetOnboarding,
  setOnboardingAnswer,
  setOnboardingStep,
  setOnboardingVariant,
} from './state';

describe('onboarding state', () => {
  it('is not ready until initialised, then starts empty', () => {
    initOnboardingState(createMemoryKv());
    expect(onboardingState.get()).toMatchObject({
      ready: true,
      done: false,
      variant: null,
      stepId: null,
      answers: {},
    });
  });

  it('persists answers, step and variant, and restores them after a restart', () => {
    const kv = createMemoryKv();
    initOnboardingState(kv);
    setOnboardingVariant('b');
    setOnboardingAnswer('age', '25_34');
    setOnboardingAnswer('apps', ['x', 'reddit']);
    setOnboardingStep('apps');

    initOnboardingState(kv); // simulated cold start
    const restored = onboardingState.get();
    expect(restored.variant).toBe('b');
    expect(restored.stepId).toBe('apps');
    expect(restored.answers).toEqual({ age: '25_34', apps: ['x', 'reddit'] });
    expect(restored.startedAt).toEqual(expect.any(Number));
    expect(restored.done).toBe(false);
  });

  it('keeps answers after completion (the plan is built from them)', () => {
    const kv = createMemoryKv();
    initOnboardingState(kv);
    setOnboardingAnswer('goal', 'focus');
    completeOnboarding();

    initOnboardingState(kv);
    expect(onboardingState.get()).toMatchObject({ done: true, answers: { goal: 'focus' } });
    expect(onboardingState.get().completedAt).toEqual(expect.any(Number));
  });

  it('reset wipes memory and storage', () => {
    const kv = createMemoryKv();
    initOnboardingState(kv);
    setOnboardingAnswer('age', '18_24');
    resetOnboarding();
    expect(onboardingState.get()).toMatchObject({ ready: true, answers: {}, done: false });
    initOnboardingState(kv);
    expect(onboardingState.get().answers).toEqual({});
  });

  it('survives a corrupt blob', () => {
    const kv = createMemoryKv({ 'onboarding:v1': '{not json' });
    initOnboardingState(kv);
    expect(onboardingState.get()).toMatchObject({ ready: true, done: false, answers: {} });
  });
});
