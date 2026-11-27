import { createLocalExperimentProvider } from '@/core/config';
import { initOnboardingState } from '@/core/onboarding';
import { createSqliteKv } from '@/core/storage';

export const kv = createSqliteKv();
export const experiments = createLocalExperimentProvider(kv);

/** Reads persisted state before the first render (the kv store is synchronous). */
export function bootstrapStorage(): void {
  initOnboardingState(kv);
}
