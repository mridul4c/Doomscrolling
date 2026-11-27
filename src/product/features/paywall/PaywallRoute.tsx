import { useIsFocused, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Linking } from 'react-native';

import { fillTemplate } from '@/core/config';
import { useEntitlement } from '@/core/entitlement';
import { useOnboardingState } from '@/core/onboarding';
import { PaywallScreen, usePaywall, type PaywallContext } from '@/core/paywall';
import { brand } from '@/product/config/brand';
import { paywallCopy, paywallHeadlines } from '@/product/config/paywallCopy';
import { purchaseConfig } from '@/product/config/purchases';
import { planPreviewCopy } from '@/product/config/resultCopy';
import { parseQuizProfile } from '@/product/domain/answers';
import { formatDecimal } from '@/product/domain/calc';
import { computeTargets } from '@/product/domain/target';
import { purchases } from '@/product/purchases';

/** Google Play's subscription management page (RevenueCat supplies a direct link when it has one). */
export function manageSubscriptionUrl(managementUrl: string | null): string {
  return (
    managementUrl ??
    `https://play.google.com/store/account/subscriptions?package=${brand.androidPackage}`
  );
}

/** "16.8 hours": the personalised number behind the headline. */
export function hoursWonLabel(answers: Parameters<typeof parseQuizProfile>[0]): string {
  const profile = parseQuizProfile(answers);
  const { hoursWonPerWeek } = computeTargets(profile.dailyHours, profile.commitment);
  const text = formatDecimal(hoursWonPerWeek);
  return `${text} ${text === '1' ? planPreviewCopy.hoursUnitOne : planPreviewCopy.hoursUnitMany}`;
}

export function PaywallRoute() {
  const router = useRouter();
  const focused = useIsFocused();
  const entitlement = useEntitlement();
  const { answers } = useOnboardingState();

  const context: PaywallContext =
    entitlement.status === 'billing_issue'
      ? 'billing_issue'
      : entitlement.status === 'expired'
        ? 'returning'
        : 'new';
  const hours = useMemo(() => hoursWonLabel(answers), [answers]);

  const state = usePaywall({
    client: purchases.client,
    exitOfferingId: purchaseConfig.exitOfferingId,
    fallbackPlan: purchaseConfig.fallbackPlan,
    planOrder: purchaseConfig.planOrder,
    messages: paywallCopy.messages,
    // While the terms page is open on top, back must close it, not open the exit offer.
    backEnabled: focused,
    onEntitlement: purchases.source.apply,
  });

  return (
    <PaywallScreen
      state={state}
      copy={paywallCopy}
      context={context}
      renderHeadline={(remote) => fillTemplate(remote ?? paywallHeadlines[context], { hours })}
      onOpenLegal={(kind) => router.push({ pathname: '/legal/[kind]', params: { kind } })}
      onManageSubscription={() =>
        void Linking.openURL(manageSubscriptionUrl(entitlement.managementUrl))
      }
    />
  );
}
