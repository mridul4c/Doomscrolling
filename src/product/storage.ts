import { createLocalExperimentProvider } from '@/core/config';
import { initOnboardingState } from '@/core/onboarding';
import { createResilientKv, createSqliteKv } from '@/core/storage';

import { reportStorageError } from './storageErrors';

/** Never throws: if the device cannot store it, this session continues from memory (and reports it). */
export const kv = createResilientKv(createSqliteKv(), (error) =>
  reportStorageError(error, 'storage.kv'),
);
export const experiments = createLocalExperimentProvider(kv);

/** Reads persisted state before the first render (the kv store is synchronous). */
export function bootstrapStorage(): void {
  initOnboardingState(kv);
}
