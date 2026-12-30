import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { fillTemplate } from '../../config/template';
import { useTheme } from '../../theme/theme';
import { Button } from '../../ui/Button';
import { Glow } from '../../ui/Glow';
import { Reveal } from '../../ui/Reveal';
import { Screen } from '../../ui/Screen';
import { Text } from '../../ui/Text';
import type { PaywallCopy } from '../copy';
import { savingsPercent } from '../pricing';
import { formatTrialDate, trialDates } from '../trialDates';
import type { PaywallState } from '../usePaywall';
import { BillingIssueBanner } from './BillingIssueBanner';
import { ExitOfferOverlay } from './ExitOfferOverlay';
import { PlanCard } from './PlanCard';
import { buildTimeline, TrialTimeline, type ReminderControl } from './TrialTimeline';

export type PaywallContext = 'new' | 'returning' | 'billing_issue';

/**
 * The button above this screen's button (in onboarding) sits in the same place, so a double tap
 * could land here. Google Play calls that an accidental subscribe; presses in the first moment
 * after the paywall appears are ignored.
 */
const ARM_DELAY_MS = 700;

export type PaywallScreenProps = {
  state: PaywallState;
  copy: PaywallCopy;
  /** Receives the offering's remote headline (if any) and returns the headline to show. */
  renderHeadline: (remoteHeadline: string | undefined) => string;
  /** One personal line under the headline, e.g. the user's own plan. */
  recap?: string;
  /** Lets the timeline show an honest reminder row. Omit where notifications are not supported. */
  reminder?: ReminderControl;
  context: PaywallContext;
  armDelayMs?: number;
  onOpenLegal: (kind: 'terms' | 'privacy') => void;
  onManageSubscription: () => void;
};

/**
 * Hard paywall: no close button. Plans, prices and the trial come from the store; copy and layout
 * variants come from config and the offering's metadata.
 */
export function PaywallScreen({
  state,
  copy,
  renderHeadline,
  recap,
  reminder,
  context,
  armDelayMs = ARM_DELAY_MS,
  onOpenLegal,
  onManageSubscription,
}: PaywallScreenProps) {
  const { colors, spacing } = useTheme();
  const { offering, plans, selectedPlan, status, message } = state;
  const meta = offering?.metadata ?? {};

  const weekly = plans.find((p) => p.type === 'weekly');
  const trialDays = selectedPlan?.trialDays ?? null;
  const benefits = meta.benefits ?? copy.benefits;
  const socialProof = meta.socialProof ?? copy.socialProof;
  const cta = trialDays
    ? fillTemplate(meta.ctaTrial ?? copy.ctaTrial, { days: trialDays })
    : (meta.ctaNoTrial ?? copy.ctaNoTrial);
  // One "now" per visit, so the dates on screen agree with each other.
  const [now] = useState(() => new Date());
  const period = selectedPlan ? copy.perPeriod[selectedPlan.type] : '';
  const disclosure = selectedPlan
    ? fillTemplate(trialDays ? copy.disclosureTrial : copy.disclosureNoTrial, {
        days: trialDays ?? 0,
        price: selectedPlan.priceString,
        period,
        date: trialDays ? formatTrialDate(trialDates(trialDays, now).endsAt) : undefined,
      })
    : null;
  const busy = state.purchasing || state.restoring;

  const armed = useRef(armDelayMs <= 0);
  useEffect(() => {
    if (armDelayMs <= 0) return;
    const timer = setTimeout(() => {
      armed.current = true;
    }, armDelayMs);
    return () => clearTimeout(timer);
  }, [armDelayMs]);
  const buy = () => {
    if (armed.current) void state.purchase();
  };

  return (
    <View style={{ flex: 1 }} testID="paywall-screen">
      <Screen background={<Glow />}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            gap: spacing.md,
            paddingTop: spacing.md,
            paddingBottom: spacing.md,
          }}
          showsVerticalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
        >
          {context === 'billing_issue' ? (
            <BillingIssueBanner
              body={copy.billingIssue.body}
              actionLabel={copy.billingIssue.manage}
              onAction={onManageSubscription}
            />
          ) : null}

          <View style={{ gap: spacing.xs }}>
            <Text variant="question" accessibilityRole="header">
              {renderHeadline(meta.headline)}
            </Text>
            {recap ? (
              <Text
                color="textMuted"
                style={{ fontSize: 15, lineHeight: 20 }}
                testID="paywall-recap"
              >
                {recap}
              </Text>
            ) : null}
          </View>

          {/* The trial explains itself; without one, say what the money buys. */}
          {status === 'ready' && trialDays && selectedPlan ? (
            <Reveal>
              <TrialTimeline
                steps={buildTimeline(trialDays, copy.timeline, {
                  now,
                  price: selectedPlan.priceString,
                  period,
                  reminder,
                })}
                copy={copy.timeline}
                reminder={reminder}
              />
            </Reveal>
          ) : (
            <View style={{ gap: spacing.xs }} testID="paywall-benefits">
              {benefits.map((benefit) => (
                <View key={benefit} style={{ flexDirection: 'row', gap: spacing.md }}>
                  <Text color="accent" accessibilityElementsHidden>
                    ✓
                  </Text>
                  <Text style={{ flex: 1, fontSize: 15, lineHeight: 20 }}>{benefit}</Text>
                </View>
              ))}
            </View>
          )}

          {status === 'loading' ? (
            <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl }}>
              <ActivityIndicator color={colors.accent} />
              <Text variant="caption" color="textMuted">
                {copy.loadingPlans}
              </Text>
            </View>
          ) : null}

          {status === 'error' ? (
            <View style={{ alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg }}>
              <Text color="textMuted" style={{ textAlign: 'center' }} testID="paywall-load-error">
                {copy.loadError}
              </Text>
              <Button
                variant="secondary"
                label={copy.retry}
                onPress={state.reload}
                testID="paywall-retry"
              />
            </View>
          ) : null}

          {status === 'ready' ? (
            <>
              <View style={{ gap: spacing.sm }} accessibilityRole="radiogroup">
                {plans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    copy={copy}
                    selected={plan.id === selectedPlan?.id}
                    savingsPercent={
                      plan.type === 'annual' && weekly ? savingsPercent(plan, weekly) : null
                    }
                    onPress={() => state.select(plan.id)}
                  />
                ))}
              </View>
              {socialProof ? (
                <Text variant="caption" color="textMuted" style={{ textAlign: 'center' }}>
                  {socialProof}
                </Text>
              ) : null}
            </>
          ) : null}

          {message ? (
            <Text
              variant="caption"
              color={message.kind === 'error' ? 'danger' : 'accent'}
              accessibilityRole="alert"
              style={{ textAlign: 'center' }}
              testID="paywall-message"
            >
              {message.text}
            </Text>
          ) : null}
        </ScrollView>

        <View style={{ gap: spacing.sm, paddingTop: spacing.sm, paddingBottom: spacing.md }}>
          <Button
            label={cta}
            onPress={buy}
            loading={state.purchasing}
            disabled={status !== 'ready' || !selectedPlan || state.restoring}
            testID="paywall-cta"
          />
          {disclosure ? (
            <View style={{ gap: 2 }}>
              <Text
                variant="bodyStrong"
                style={{ textAlign: 'center', fontSize: 14, lineHeight: 19 }}
                testID="paywall-disclosure"
              >
                {disclosure}
              </Text>
              <Text
                variant="caption"
                color="textMuted"
                style={{ textAlign: 'center', fontSize: 12, lineHeight: 16 }}
                testID="paywall-renewal-note"
              >
                {copy.renewalNote}
              </Text>
            </View>
          ) : null}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingHorizontal: spacing.xs,
            }}
          >
            <FooterLink
              label={copy.restore}
              onPress={state.restore}
              disabled={busy}
              testID="paywall-restore"
            />
            <FooterLink
              label={copy.terms}
              onPress={() => onOpenLegal('terms')}
              testID="paywall-terms"
            />
            <FooterLink
              label={copy.privacy}
              onPress={() => onOpenLegal('privacy')}
              testID="paywall-privacy"
            />
          </View>
        </View>
      </Screen>

      {state.exitOffer.visible && state.exitOffer.offering ? (
        <ExitOfferOverlay
          offering={state.exitOffer.offering}
          regularPlans={plans}
          copy={copy}
          purchasing={state.purchasing}
          onClaim={state.exitOffer.purchase}
          onDecline={state.exitOffer.dismiss}
        />
      ) : null}
    </View>
  );
}

function FooterLink({
  label,
  onPress,
  disabled = false,
  testID,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID: string;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      testID={testID}
      style={{ minHeight: 32, justifyContent: 'center' }}
    >
      <Text variant="caption" color="textMuted" style={{ textDecorationLine: 'underline' }}>
        {label}
      </Text>
    </Pressable>
  );
}
