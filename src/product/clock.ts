import { createStore, useStore } from '@/core/state/store';
import { toLocalDate, useLocalDate, type LocalDate } from '@/core/time';

import { devToolsEnabled } from './qa';
import { kv } from './storage';

const KEY = 'dev:dayOffset';
const DAY_MS = 86_400_000;

/** Dev builds can jump forward in time to try streaks, milestones and the 30-day plan. */
const offsetDays = createStore<number>(devToolsEnabled ? Number(kv.get(KEY) ?? 0) || 0 : 0);

/** The app's "now". Real time, plus a dev-only offset. */
export function appNow(): Date {
  return new Date(Date.now() + (devToolsEnabled ? offsetDays.get() * DAY_MS : 0));
}

export function advanceDevDays(days: number): void {
  if (!devToolsEnabled) return;
  offsetDays.set((d) => d + days);
  kv.set(KEY, String(offsetDays.get()));
}

export function resetDevClock(): void {
  if (!devToolsEnabled) return;
  offsetDays.set(0);
  kv.remove(KEY);
}

/** Today's local date for the UI. */
export function useAppToday(): LocalDate {
  const offset = useStore(offsetDays);
  // `appNow` reads the same store; passing the offset makes the hook re-evaluate when it changes.
  return useLocalDate(offsetKeyedNow(offset));
}

const cache = new Map<number, () => Date>();
function offsetKeyedNow(offset: number): () => Date {
  let fn = cache.get(offset);
  if (!fn) {
    fn = () => new Date(Date.now() + (devToolsEnabled ? offset * DAY_MS : 0));
    cache.set(offset, fn);
  }
  return fn;
}

/** For code that needs today without React. */
export const todayNow = (): LocalDate => toLocalDate(appNow());
