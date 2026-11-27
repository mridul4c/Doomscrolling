import type { AnalyticsProvider } from '../types';

/** Dev provider: prints events so funnels can be checked without Firebase. */
export function createConsoleProvider(
  log: (...args: unknown[]) => void = console.log,
): AnalyticsProvider {
  return {
    name: 'console',
    logEvent: (name, params) => log(`[analytics] ${name}`, params),
    setUserProperty: (name, value) => log(`[analytics] user_property ${name}=${value}`),
    setCollectionEnabled: (enabled) => log(`[analytics] collection ${enabled ? 'on' : 'off'}`),
    reset: () => log('[analytics] reset'),
  };
}
