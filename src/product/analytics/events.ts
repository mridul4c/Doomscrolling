export {};

/** App-usage events (core owns onboarding + paywall). Never include screen-time numbers. */
declare module '@/core/analytics/types' {
  interface AnalyticsEventMap {
    task_completed: { day: number; task_id: string };
    urge_logged: { resisted: boolean; duration_s?: number };
    usage_access_granted: { source: 'onboarding' | 'settings' };
    usage_access_denied: { source: 'onboarding' | 'settings' };
    milestone_shared: { milestone: 7 | 14 | 30; format: 'story' | 'square' };
    reminders_changed: { enabled: boolean };
    reminder_time_changed: { which: 'morning' | 'evening' };
    manage_subscription_tapped: Record<string, never>;
    plan_reset: Record<string, never>;
    data_deleted: Record<string, never>;
  }
}
