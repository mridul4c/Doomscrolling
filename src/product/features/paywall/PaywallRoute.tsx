import { useIsFocused, useRouter } from 'expo-router';
import { useMemo } from 'react';

import { track } from '@/core/analytics';
import { fillTemplate } from '@/core/config';
import { useEntitlement } from '@/core/entitlement';
import { openUrl } from '@/core/linking/openUrl';
import { useOnboardingState } from '@/core/onboarding';
import { PaywallScreen, usePaywall, type PaywallContext } from '@/core/paywall';
import { brand } from '@/product/config/brand';
import { appNow } from '@/product/clock';
import { paywallCopy, paywallHeadlines, paywallRecap } from '@/product/config/paywallCopy';
import { purchaseConfig } from '@/product/config/purchases';
import { planPreviewCopy } from '@/product/config/resultCopy';
import { parseQuizProfile } from '@/product/domain/answers';
import { formatDecimal } from '@/product/domain/calc';
import { goalDateLabel } from '@/product/domain/format';
import { buildPlan } from '@/product/domain/plan';
import { computeTargets } from '@/product/domain/target';
import { purchases } from '@/product/purchases';
import { useReminders, useStartReminders } from '@/product/reminders/context';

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
  const { answers, completedAt } = useOnboardingState();
  const reminders = useReminders();

  const context: PaywallContext =
    entitlement.status === 'billing_issue'
      ? 'billing_issue'
      : entitlement.status === 'expired'
        ? 'returning'
        : 'new';
  const hours = useMemo(() => hoursWonLabel(answers), [answers]);
  const recap = useMemo(() => {
    const profile = parseQuizProfile(answers);
    return fillTemplate(paywallRecap, {
      from: formatDecimal(profile.dailyHours),
      to: formatDecimal(computeTargets(profile.dailyHours, profile.commitment).dayThirtyHours),
      date: goalDateLabel(appNow()),
    });
  }, [answers]);

  const waiting = useMemo(
    () =>
      context === 'new' && completedAt
        ? { since: completedAt, firstTask: buildPlan(parseQuizProfile(answers))[0].title }
        : null,
    [context, completedAt, answers],
  );
  useStartReminders(waiting);

  const enableReminder = async () => {
    const result = await reminders.requestPermission();
    track('trial_reminder_requested', { result });
    if (result === 'blocked') reminders.openSystemSettings();
  };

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
      recap={context === 'new' ? recap : undefined}
      reminder={
        reminders.state.supported && reminders.state.permission
          ? {
              on: reminders.state.permission.status === 'granted',
              onEnable: () => void enableReminder(),
            }
          : undefined
      }
      renderHeadline={(remote) => fillTemplate(remote ?? paywallHeadlines[context], { hours })}
      onOpenLegal={(kind) => router.push({ pathname: '/legal/[kind]', params: { kind } })}
      onManageSubscription={() => void openUrl(manageSubscriptionUrl(entitlement.managementUrl))}
    />
  );
}
