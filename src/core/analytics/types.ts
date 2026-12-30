export type EventParamValue = string | number | boolean;
export type EventParams = Record<string, EventParamValue>;

/**
 * Typed event catalogue. Core owns the onboarding + paywall funnel; products add their own
 * events by augmenting this interface:
 *
 *   declare module '@/core/analytics/types' {
 *     interface AnalyticsEventMap { task_completed: { day: number } }
 *   }
 *
 * Privacy rule: never put per-app usage or daily screen-time totals in params.
 */
export interface AnalyticsEventMap {
  // Onboarding funnel
  onboarding_step_viewed: { step_id: string; step_index: number; variant?: string };
  onboarding_answer: { step_id: string; step_index: number; answer: string };
  /** The user made the commitment, by holding or by tapping the alternative. */
  pledge_made: { step_id: string; method: 'hold' | 'tap' };
  onboarding_completed: { variant?: string; duration_s?: number };
  result_viewed: { source: 'self_reported'; years_bucket: number } | { source: 'measured' };
  /** The share sheet was opened. Android reports neither the target app nor completion. */
  result_shared: { format: 'story' | 'square' };
  notification_permission: { granted: boolean; source?: 'onboarding' | 'settings' | 'trial' };
  // Paywall funnel
  paywall_viewed: { variant: string; offering_id?: string };
  plan_selected: { package_id: string; offering_id?: string };
  trial_started: { package_id: string; offering_id?: string };
  purchase_completed: { package_id: string; offering_id?: string; is_trial: boolean };
  purchase_failed: { reason: string; package_id?: string };
  exit_offer_viewed: { offering_id?: string; trigger?: 'back' | 'purchase_cancelled' };
  exit_offer_converted: { package_id: string; offering_id?: string };
  restore_tapped: { outcome?: string };
}

export type AnalyticsEventName = keyof AnalyticsEventMap;

/** Events with no required params can be tracked without a second argument. */
export type TrackArgs<K extends AnalyticsEventName> =
  Record<string, never> extends AnalyticsEventMap[K]
    ? [props?: AnalyticsEventMap[K]]
    : [props: AnalyticsEventMap[K]];

export type AnalyticsProvider = {
  readonly name: string;
  logEvent: (name: string, params: EventParams) => void;
  setUserProperty: (name: string, value: string | null) => void;
  setCollectionEnabled: (enabled: boolean) => void;
  /** Called by "delete all data". */
  reset: () => void;
};

export type CrashReporter = {
  readonly name: string;
  recordError: (error: unknown, context?: string) => void;
  log: (message: string) => void;
  setCollectionEnabled: (enabled: boolean) => void;
};
