import { isValidEventName, sanitizeParams } from './sanitize';
import type { AnalyticsEventName, AnalyticsProvider, CrashReporter, TrackArgs } from './types';

export type Analytics = {
  track: <K extends AnalyticsEventName>(name: K, ...args: TrackArgs<K>) => void;
  setUserProperty: (name: string, value: string | null) => void;
  setCollectionEnabled: (enabled: boolean) => void;
  reset: () => void;
  recordError: (error: unknown, context?: string) => void;
  log: (message: string) => void;
};

function safely(label: string, fn: () => void): void {
  try {
    fn();
  } catch (error) {
    // Analytics must never take the app down.
    if (__DEV__) console.warn(`[analytics] ${label} failed`, error);
  }
}

/** Fans one call out to every provider; one provider failing never affects the others. */
export function createAnalytics(
  providers: AnalyticsProvider[],
  crashReporters: CrashReporter[] = [],
): Analytics {
  return {
    track: (name, ...args) => {
      if (!isValidEventName(name)) {
        if (__DEV__) console.warn(`[analytics] invalid event name "${name}"`);
        return;
      }
      const params = sanitizeParams(args[0] as Record<string, unknown> | undefined);
      for (const p of providers) safely(`${p.name}.logEvent`, () => p.logEvent(name, params));
    },
    setUserProperty: (name, value) => {
      for (const p of providers)
        safely(`${p.name}.setUserProperty`, () => p.setUserProperty(name, value));
    },
    setCollectionEnabled: (enabled) => {
      for (const p of providers)
        safely(`${p.name}.setCollectionEnabled`, () => p.setCollectionEnabled(enabled));
      for (const c of crashReporters)
        safely(`${c.name}.setCollectionEnabled`, () => c.setCollectionEnabled(enabled));
    },
    reset: () => {
      for (const p of providers) safely(`${p.name}.reset`, () => p.reset());
    },
    recordError: (error, context) => {
      for (const c of crashReporters)
        safely(`${c.name}.recordError`, () => c.recordError(error, context));
    },
    log: (message) => {
      for (const c of crashReporters) safely(`${c.name}.log`, () => c.log(message));
    },
  };
}

const noop: Analytics = createAnalytics([]);
let instance: Analytics = noop;

/** Called once at startup by the product's bootstrap. */
export function initAnalytics(analytics: Analytics): void {
  instance = analytics;
}

/** `track('paywall_viewed', { variant: 'weekly_default' })` — typed per event. */
export const track: Analytics['track'] = (name, ...args) => instance.track(name, ...args);
export const setUserProperty: Analytics['setUserProperty'] = (n, v) =>
  instance.setUserProperty(n, v);
export const setAnalyticsEnabled: Analytics['setCollectionEnabled'] = (e) =>
  instance.setCollectionEnabled(e);
export const resetAnalytics: Analytics['reset'] = () => instance.reset();
export const recordError: Analytics['recordError'] = (e, c) => instance.recordError(e, c);
export const logBreadcrumb: Analytics['log'] = (m) => instance.log(m);
