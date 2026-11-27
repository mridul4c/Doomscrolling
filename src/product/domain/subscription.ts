import { fillTemplate } from '@/core/config';
import type { EntitlementState } from '@/core/entitlement';

import { settingsCopy } from '../config/settingsCopy';

const copy = settingsCopy.subscription;

export const formatSubscriptionDate = (date: Date): string =>
  date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** One line for the Settings screen: what the user has and when it changes. */
export function describeSubscription(
  state: EntitlementState,
  formatDate: (date: Date) => string = formatSubscriptionDate,
): string {
  const date = state.expiresAt ? formatDate(state.expiresAt) : null;
  const cancelled = state.willRenew === false;
  switch (state.status) {
    case 'trial':
      return date
        ? fillTemplate(cancelled ? copy.trialCancelled : copy.trial, { date })
        : copy.activeNoDate;
    case 'active':
      return date
        ? fillTemplate(cancelled ? copy.activeCancelled : copy.active, { date })
        : copy.activeNoDate;
    case 'grace':
      return copy.grace;
    default:
      return copy.none;
  }
}
