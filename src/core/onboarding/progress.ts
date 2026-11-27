import { createStore, useStore, type Store } from '../state/store';

export type OnboardingProgress = {
  /** Persisted state has been read. M1 has nothing to read, so it starts ready. */
  ready: boolean;
  done: boolean;
};

/** In-memory in M1; M2 persists it in SQLite and resumes mid-flow. */
export const onboardingProgress: Store<OnboardingProgress> = createStore<OnboardingProgress>({
  ready: true,
  done: false,
});

export function useOnboardingProgress(): OnboardingProgress {
  return useStore(onboardingProgress);
}

export function completeOnboarding(): void {
  onboardingProgress.set((prev) => ({ ...prev, done: true }));
}
