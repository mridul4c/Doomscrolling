import type { PaywallMessages } from './usePaywall';

/** Every string the paywall shows. Owned by the product (and A/B-able); `{placeholders}` are filled by the screens. */
export type PaywallCopy = {
  /** Fallback headline per situation; `{hours}` etc. are filled by the product before passing in. */
  benefits: string[];
  socialProof?: string;
  planNames: Record<'weekly' | 'annual' | 'other', string>;
  /** "week" / "year", used in price lines and disclosures. */
  perPeriod: Record<'weekly' | 'annual' | 'other', string>;
  /** `{price}`, `{period}` */
  priceLine: string;
  /** Shown beside annual plans that have a per-week price. `{perWeek}` */
  perWeekLine: string;
  badges: { trial: string; savings: string };
  ctaTrial: string;
  ctaNoTrial: string;
  /**
   * The line right under the button, in full-strength text: what is paid and when.
   * `{days}`, `{price}`, `{period}`, `{date}` (first charge).
   */
  disclosureTrial: string;
  disclosureNoTrial: string;
  /** Google Play: say that a subscription is needed, that it renews, and how to cancel. */
  renewalNote: string;
  timeline: {
    today: string;
    todayBody: string;
    /** `{days}`, `{date}` */
    inDays: string;
    tomorrow: string;
    /** Shown when notifications are on, and when they are off. */
    reminderOn: string;
    reminderOff: string;
    remindMe: string;
    /** `{price}`, `{period}` */
    endBody: string;
  };
  restore: string;
  terms: string;
  privacy: string;
  loadingPlans: string;
  loadError: string;
  retry: string;
  billingIssue: { body: string; manage: string };
  exitOffer: {
    /** Used only when the offer really is cheaper than the regular plan. */
    title: string;
    titlePlain: string;
    /** `{price}`, `{period}` */
    body: string;
    /** `{percent}` */
    badge: string;
    /** `{price}` */
    was: string;
    cta: string;
    decline: string;
  };
  messages: PaywallMessages;
};
