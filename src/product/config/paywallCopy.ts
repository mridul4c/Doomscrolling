import type { PaywallCopy } from '@/core/paywall';

/** Headline per situation. `{hours}` is the personalised "hours won back a week". */
export const paywallHeadlines = {
  new: 'Win back {hours} a week',
  returning: 'Pick up where you left off',
  billing_issue: 'Fix your payment to keep going',
} as const;

/** The user's own plan, under the headline. */
export const paywallRecap = 'Your plan is ready: {from} h to {to} h a day by {date}.';

/**
 * Paywall copy. Any of benefits, social proof, headline and CTA labels can be overridden remotely
 * through the RevenueCat offering's metadata, so they can be A/B tested without a release.
 */
export const paywallCopy: PaywallCopy = {
  benefits: [
    'A 30-day plan, one small task a day',
    'Real screen-time tracking',
    'A 60-second pause for when the urge hits',
  ],
  planNames: { weekly: 'Weekly', annual: 'Yearly', other: 'Plan' },
  perPeriod: { weekly: 'week', annual: 'year', other: 'period' },
  priceLine: '{price} / {period}',
  perWeekLine: '{perWeek} / week',
  badges: { trial: '{days}-day free trial', savings: 'Save {percent}%' },
  ctaTrial: 'Start my {days}-day free trial',
  ctaNoTrial: 'Start my plan',
  disclosureTrial: 'Free until {date}, then {price} per {period}.',
  disclosureNoTrial: '{price} per {period}, charged today.',
  renewalNote:
    'QuitScroll needs a subscription. It renews automatically; cancel any time in Google Play → Subscriptions.',
  timeline: {
    today: 'Today',
    todayBody: 'Everything unlocks. Nothing to pay.',
    inDays: 'In {days} days',
    tomorrow: 'Tomorrow',
    reminderOn: "We'll remind you the trial is ending.",
    reminderOff: 'Want a reminder first?',
    remindMe: 'Remind me',
    endBody: '{price} per {period}, unless you cancel.',
  },
  restore: 'Restore purchases',
  terms: 'Terms',
  privacy: 'Privacy',
  loadingPlans: 'Loading plans…',
  loadError: "We couldn't load the plans. Check your connection and try again.",
  retry: 'Try again',
  billingIssue: {
    body: "Google Play couldn't charge your payment method. Update it to keep your access.",
    manage: 'Update payment method',
  },
  exitOffer: {
    title: 'Before you go: a lower price',
    titlePlain: 'Before you go: one more option',
    body: '{price} per {period}. Renews automatically until you cancel in Google Play.',
    badge: 'Save {percent}%',
    was: 'Regular price {price}',
    cta: 'Claim this offer',
    decline: 'No thanks',
  },
  messages: {
    failures: {
      network: 'No connection. Check your internet and try again.',
      store: "Google Play couldn't complete the purchase. Please try again.",
      not_allowed: "This purchase isn't allowed on this device or account.",
      unavailable: "This plan isn't available right now. Try another one.",
      already_owned: 'You already have this plan. Restoring your access…',
      entitlement_missing:
        "Your purchase went through but we couldn't unlock access. Tap Restore purchases, or contact support.",
      unknown: 'Something went wrong. Please try again.',
    },
    cancelled: "No problem, you weren't charged. Your plan is saved.",
    pending: "Your payment is pending. We'll unlock QuitScroll as soon as it completes.",
    restoreNothing: 'No purchases found to restore.',
    restoreSuccess: 'Welcome back. Your access is restored.',
  },
};

export const verifyCopy = {
  title: "We can't check your subscription",
  body: 'Connect to the internet and try again. If you already subscribed, your access will return.',
  retry: 'Try again',
  restore: 'Restore purchases',
  restoreNothing: 'No purchases found to restore.',
} as const;

export const subscriptionNoticeCopy = {
  graceBody: "There's a problem with your payment. Update it in Google Play to keep your access.",
  graceAction: 'Update payment method',
} as const;
