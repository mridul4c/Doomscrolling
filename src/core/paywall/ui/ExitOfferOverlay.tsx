import { View } from 'react-native';

import { fillTemplate } from '../../config/template';
import { useTheme } from '../../theme/theme';
import { Button } from '../../ui/Button';
import { Screen } from '../../ui/Screen';
import { Text } from '../../ui/Text';
import type { PaywallCopy } from '../copy';
import { discountPercent } from '../pricing';
import type { PaywallOffering, Plan } from '../types';

/** Picks the plan to feature: annual if the offer has one, else the first. */
export function featuredExitPlan(offering: PaywallOffering): Plan | undefined {
  return offering.plans.find((p) => p.type === 'annual') ?? offering.plans[0];
}

/**
 * One discounted offer, shown at most once per session when the user backs out. Declining returns
 * to the paywall; the app stays locked either way.
 */
export function ExitOfferOverlay({
  offering,
  regularPlans,
  copy,
  purchasing,
  onClaim,
  onDecline,
}: {
  offering: PaywallOffering;
  /** The paywall's regular plans, to show the price this replaces. */
  regularPlans: Plan[];
  copy: PaywallCopy;
  purchasing: boolean;
  onClaim: (planId: string) => void;
  onDecline: () => void;
}) {
  const { colors, radii, spacing } = useTheme();
  const plan = featuredExitPlan(offering);
  if (!plan) return null;

  const regular = regularPlans.find((p) => p.type === plan.type);
  const percent = discountPercent(plan, regular);
  const period = copy.perPeriod[plan.type];

  return (
    <View
      testID="exit-offer"
      accessibilityViewIsModal
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        backgroundColor: colors.bg,
      }}
    >
      <Screen>
        <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }}>
          <Text variant="title" accessibilityRole="header">
            {percent ? copy.exitOffer.title : copy.exitOffer.titlePlain}
          </Text>
          <View
            style={{
              gap: spacing.sm,
              padding: spacing.xl,
              borderRadius: radii.lg,
              borderWidth: 2,
              borderColor: colors.accent,
              backgroundColor: colors.accentMuted,
            }}
          >
            {percent ? (
              <View
                style={{
                  alignSelf: 'flex-start',
                  paddingVertical: 3,
                  paddingHorizontal: 10,
                  borderRadius: radii.pill,
                  backgroundColor: colors.accent,
                }}
              >
                <Text variant="caption" color="textOnAccent">
                  {fillTemplate(copy.exitOffer.badge, { percent })}
                </Text>
              </View>
            ) : null}
            <Text variant="numeral" color="accent">
              {plan.priceString}
            </Text>
            <Text color="textMuted">
              {fillTemplate(copy.exitOffer.body, { price: plan.priceString, period })}
            </Text>
            {regular ? (
              <Text
                variant="caption"
                color="textMuted"
                style={{ textDecorationLine: 'line-through' }}
              >
                {fillTemplate(copy.exitOffer.was, { price: regular.priceString })}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
          <Button
            label={copy.exitOffer.cta}
            loading={purchasing}
            onPress={() => onClaim(plan.id)}
            testID="exit-offer-cta"
          />
          <Button
            variant="ghost"
            label={copy.exitOffer.decline}
            disabled={purchasing}
            onPress={onDecline}
            testID="exit-offer-decline"
          />
        </View>
      </Screen>
    </View>
  );
}
