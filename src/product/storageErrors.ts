import { recordError } from '@/core/analytics';

// Storage opens before analytics is set up, so early failures wait here and are sent once it is.
const pending: { error: unknown; context: string }[] = [];
let ready = false;

export function reportStorageError(error: unknown, context: string): void {
  if (ready) recordError(error, context);
  else pending.push({ error, context });
}

/** Called by `bootstrapAnalytics` once the providers exist. */
export function flushStorageErrors(): void {
  ready = true;
  for (const { error, context } of pending.splice(0)) recordError(error, context);
}
