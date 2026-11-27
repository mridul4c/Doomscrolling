import { Pressable, View } from 'react-native';

import { fillTemplate } from '../../config/template';
import { useTheme } from '../../theme/theme';
import { Text } from '../../ui/Text';
import type { PaywallCopy } from '../copy';
import type { Plan } from '../types';

export type PlanCardProps = {
  plan: Plan;
  selected: boolean;
  copy: PaywallCopy;
  /** Whole percent saved against paying weekly for a year (annual plans only). */
  savingsPercent: number | null;
  onPress: () => void;
};

export function PlanCard({ plan, selected, copy, savingsPercent, onPress }: PlanCardProps) {
  const { colors, radii, spacing } = useTheme();
  const name = copy.planNames[plan.type];
  const period = copy.perPeriod[plan.type];

  const priceLine = fillTemplate(copy.priceLine, { price: plan.priceString, period });
  const perWeekLine =
    plan.type === 'annual' && plan.pricePerWeekString
      ? fillTemplate(copy.perWeekLine, { perWeek: plan.pricePerWeekString })
      : null;
  const badges = [
    plan.trialDays ? fillTemplate(copy.badges.trial, { days: plan.trialDays }) : null,
    savingsPercent ? fillTemplate(copy.badges.savings, { percent: savingsPercent }) : null,
  ].filter((b): b is string => b !== null);

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={[name, priceLine, perWeekLine, ...badges].filter(Boolean).join(', ')}
      onPress={onPress}
      testID={`plan-${plan.id}`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        borderRadius: radii.md,
        borderWidth: 2,
        borderColor: selected ? colors.accent : colors.border,
        backgroundColor: selected ? colors.accentMuted : colors.surface,
        opacity: pressed ? 0.9 : 1,
      })}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 2,
          borderColor: selected ? colors.accent : colors.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {selected ? (
          <View
            style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent }}
          />
        ) : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{name}</Text>
        <Text variant="caption" color="textMuted">
          {priceLine}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        {badges.map((badge) => (
          <View
            key={badge}
            style={{
              paddingVertical: 3,
              paddingHorizontal: 8,
              borderRadius: radii.pill,
              backgroundColor: colors.accent,
            }}
          >
            <Text variant="caption" color="textOnAccent" style={{ fontSize: 12, lineHeight: 16 }}>
              {badge}
            </Text>
          </View>
        ))}
        {perWeekLine ? (
          <Text variant="caption" color="textMuted" style={{ fontSize: 12, lineHeight: 16 }}>
            {perWeekLine}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
