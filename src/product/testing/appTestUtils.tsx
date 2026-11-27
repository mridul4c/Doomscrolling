import type { ReactNode } from 'react';

import { createMemoryKv, migrate } from '@/core/storage';
import { createTestDb } from '@/core/storage/testing/nodeSqlite';
import { ThemeProvider } from '@/core/theme';
import { initOnboardingState, setOnboardingAnswer } from '@/core/onboarding';

import { createAppData, type AppData } from '../data/appData';
import { AppDataProvider } from '../data/context';
import { migrations } from '../data/schema';

export const quizAnswers = {
  age: '25_34',
  screen_time: 6,
  scroll_windows: ['evening'],
  apps: ['instagram'],
  feeling: 'drained',
  time_back: ['reading'],
  goal: 'cut_scrolling',
  past_attempts: 'never',
  commitment: 'serious',
};

/** A real (in-memory) database + key-value store wired like the app, for screen tests. */
export function createTestApp() {
  const db = createTestDb();
  migrate(db, migrations);
  const kv = createMemoryKv();
  const data: AppData = createAppData({ db, kv, now: () => new Date() });

  // The screens read the quiz answers (to start the plan) from onboarding state.
  initOnboardingState(createMemoryKv());
  for (const [id, value] of Object.entries(quizAnswers)) {
    setOnboardingAnswer(id, value as string | number | string[]);
  }

  const wrap = (node: ReactNode) => (
    <ThemeProvider>
      <AppDataProvider data={data}>{node}</AppDataProvider>
    </ThemeProvider>
  );
  return { data, db, kv, wrap };
}
