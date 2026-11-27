import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { createStore, useStore } from '@/core/state/store';

import type { UsageAccess, UsageAccessState, AccessSource } from './access';
import type { UsageClient } from './client';

type UsageContextValue = { access: UsageAccess | null; client: UsageClient | null };

const UsageContext = createContext<UsageContextValue>({ access: null, client: null });

/** Used when no provider is mounted (tests, previews): tracking is simply not supported. */
const UNSUPPORTED = createStore<UsageAccessState>({
  status: 'unsupported',
  explainer: null,
  declined: false,
});

export function UsageProvider({
  access,
  client,
  children,
}: {
  access: UsageAccess;
  client: UsageClient;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ access, client }), [access, client]);

  // The permission is switched on in Android's settings, so re-check whenever we come back.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') access.refresh();
    });
    return () => subscription.remove();
  }, [access]);

  return <UsageContext.Provider value={value}>{children}</UsageContext.Provider>;
}

export function useUsageContext(): UsageContextValue {
  return useContext(UsageContext);
}

export function useUsageAccess() {
  const { access, client } = useContext(UsageContext);
  const state = useStore(access?.store ?? UNSUPPORTED);
  return {
    state,
    request: (source: AccessSource) => access?.request(source) ?? Promise.resolve(false),
    openSettings: () => access?.openSettings(),
    decline: () => access?.decline(),
    /** Android's own Usage access list (the only place access can be switched off). */
    openAndroidSettings: () => client?.openAccessSettings(),
  };
}
