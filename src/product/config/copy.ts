/**
 * User-facing strings that are not part of the quiz/plan configs. Everything exported from
 * `product/config/*` is scanned by the copy-lint test (no medical or diagnostic language).
 */
export const copy = {
  tagline: 'Win back the hours your phone is taking.',
  placeholders: {
    onboarding: {
      title: 'Your phone is taking more than you think.',
      cta: 'Start',
    },
    paywall: {
      title: 'Win back your time',
      body: 'Plans load from RevenueCat in a later milestone.',
    },
    app: {
      title: 'Today',
      body: 'Phone score, daily task and streak arrive in a later milestone.',
    },
  },
} as const;
