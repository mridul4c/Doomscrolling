import { createStore, useStore, type Store } from '../state/store';
import type { KeyValueStore } from '../storage/kv';
import type { AnswerValue, Answers } from './engine';

export type OnboardingState = {
  /** Persisted state has been read (immediately after init: the kv store is synchronous). */
  ready: boolean;
  done: boolean;
  variant: string | null;
  /** Last step shown, for resuming after the app is killed. */
  stepId: string | null;
  answers: Answers;
  startedAt: number | null;
  completedAt: number | null;
};

const STORAGE_KEY = 'onboarding:v1';

const EMPTY: Omit<OnboardingState, 'ready'> = {
  done: false,
  variant: null,
  stepId: null,
  answers: {},
  startedAt: null,
  completedAt: null,
};

export const onboardingState: Store<OnboardingState> = createStore<OnboardingState>({
  ...EMPTY,
  ready: false,
});

let kv: KeyValueStore | null = null;

function parse(raw: string | null): Omit<OnboardingState, 'ready'> {
  if (!raw) return { ...EMPTY };
  try {
    const data = JSON.parse(raw) as Partial<Omit<OnboardingState, 'ready'>>;
    return {
      done: data.done === true,
      variant: typeof data.variant === 'string' ? data.variant : null,
      stepId: typeof data.stepId === 'string' ? data.stepId : null,
      answers: data.answers && typeof data.answers === 'object' ? data.answers : {},
      startedAt: typeof data.startedAt === 'number' ? data.startedAt : null,
      completedAt: typeof data.completedAt === 'number' ? data.completedAt : null,
    };
  } catch {
    return { ...EMPTY }; // corrupt blob: start over rather than crash
  }
}

function persist(): void {
  if (!kv) return;
  const { ready: _ready, ...rest } = onboardingState.get();
  kv.set(STORAGE_KEY, JSON.stringify(rest));
}

function update(patch: Partial<Omit<OnboardingState, 'ready'>>): void {
  onboardingState.set((prev) => ({ ...prev, ...patch }));
  persist();
}

/** Call once at startup (synchronous). Tests pass an in-memory store. */
export function initOnboardingState(store: KeyValueStore): void {
  kv = store;
  onboardingState.set({ ...parse(store.get(STORAGE_KEY)), ready: true });
}

export function useOnboardingState(): OnboardingState {
  return useStore(onboardingState);
}

export function setOnboardingVariant(variant: string): void {
  update({ variant });
}

export function setOnboardingStep(stepId: string): void {
  const { startedAt } = onboardingState.get();
  update({ stepId, startedAt: startedAt ?? Date.now() });
}

export function setOnboardingAnswer(stepId: string, value: AnswerValue): void {
  update({ answers: { ...onboardingState.get().answers, [stepId]: value } });
}

export function completeOnboarding(): void {
  update({ done: true, completedAt: Date.now() });
}

/** Drops everything, e.g. after the under-18 gate or "reset plan". */
export function resetOnboarding(): void {
  kv?.remove(STORAGE_KEY);
  onboardingState.set({ ...EMPTY, ready: true });
}
