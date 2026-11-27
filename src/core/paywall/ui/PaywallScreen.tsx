import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { fillTemplate } from '../../config/template';
import { useTheme } from '../../theme/theme';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { Text } from '../../ui/Text';
import type { PaywallCopy } from '../copy';
import { savingsPercent } from '../pricing';
import type { PaywallState } from '../usePaywall';
import { BillingIssueBanner } from './BillingIssueBanner';
import { ExitOfferOverlay } from './ExitOfferOverlay';
import { PlanCard } from './PlanCard';
import { TrialTimeline } from './TrialTimeline';

export type PaywallContext = 'new' | 'returning' | 'billing_issue';

export type PaywallScreenProps = {
  state: PaywallState;
  copy: PaywallCopy;
  /** Receives the offering's remote headline (if any) and returns the headline to show. */
  renderHeadline: (remoteHeadline: string | undefined) => string;
  context: PaywallContext;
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
  context,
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
  const cta = trialDays ? (meta.ctaTrial ?? copy.ctaTrial) : (meta.ctaNoTrial ?? copy.ctaNoTrial);
  const disclosure = selectedPlan
    ? fillTemplate(trialDays ? copy.disclosureTrial : copy.disclosureNoTrial, {
        days: trialDays ?? 0,
        price: selectedPlan.priceString,
        period: copy.perPeriod[selectedPlan.type],
      })
    : null;
  const busy = state.purchasing || state.restoring;

  return (
    <View style={{ flex: 1 }} testID="paywall-screen">
      <Screen>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            gap: spacing.lg,
            paddingTop: spacing.lg,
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

          <Text variant="question" accessibilityRole="header">
            {renderHeadline(meta.headline)}
          </Text>

          <View style={{ gap: spacing.xs }}>
            {benefits.map((benefit) => (
              <View key={benefit} style={{ flexDirection: 'row', gap: spacing.md }}>
                <Text color="accent" accessibilityElementsHidden>
                  ✓
                </Text>
                <Text style={{ flex: 1, fontSize: 15, lineHeight: 20 }}>{benefit}</Text>
              </View>
            ))}
          </View>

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
              {trialDays ? <TrialTimeline trialDays={trialDays} copy={copy.timeline} /> : null}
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
            onPress={state.purchase}
            loading={state.purchasing}
            disabled={status !== 'ready' || !selectedPlan || state.restoring}
            testID="paywall-cta"
          />
          {disclosure ? (
            <Text
              variant="caption"
              color="textMuted"
              style={{ textAlign: 'center', fontSize: 12, lineHeight: 16 }}
            >
              {disclosure}
            </Text>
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
