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
  /** `{days}`, `{price}`, `{period}`. Must state price, billing period and that it renews. */
  disclosureTrial: string;
  disclosureNoTrial: string;
  timeline: {
    today: string;
    todayBody: string;
    reminderBody: string;
    endBody: string;
    /** `{day}` */
    dayLabel: string;
  };
  restore: string;
  terms: string;
  privacy: string;
  loadingPlans: string;
  loadError: string;
  retry: string;
  billingIssue: { body: string; manage: string };
  exitOffer: {
    title: string;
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
