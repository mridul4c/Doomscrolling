import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import { makeEntitlementState, type EntitlementSource, type EntitlementState } from './types';

const EntitlementContext = createContext<EntitlementState>(makeEntitlementState('loading'));

export function EntitlementProvider({
  source,
  children,
}: {
  source: EntitlementSource;
  children: ReactNode;
}) {
  const subscribe = useCallback(
    (onChange: () => void) => source.subscribe(() => onChange()),
    [source],
  );
  const state = useSyncExternalStore(subscribe, source.get, source.get);

  useEffect(() => {
    void source.refresh();
  }, [source]);

  return <EntitlementContext.Provider value={state}>{children}</EntitlementContext.Provider>;
}

/** The only way UI should read subscription state. */
export function useEntitlement(): EntitlementState {
  return useContext(EntitlementContext);
}
