import { createContext, useContext, type ReactNode } from 'react';

import { useStore } from '@/core/state/store';

import type { AppData, AppSnapshot } from './appData';

const AppDataContext = createContext<AppData | null>(null);

export function AppDataProvider({ data, children }: { data: AppData; children: ReactNode }) {
  return <AppDataContext.Provider value={data}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppData {
  const data = useContext(AppDataContext);
  if (!data) throw new Error('useAppData must be used inside <AppDataProvider>');
  return data;
}

/** The app's stored data. Re-renders whenever it changes. */
export function useAppSnapshot(): AppSnapshot {
  return useStore(useAppData().store);
}
