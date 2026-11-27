import { useMemo } from 'react';
import { View } from 'react-native';

import { LineChart } from '@/core/charts';
import { fillTemplate } from '@/core/config';
import type { CustomStepProps } from '@/core/onboarding';
import { StepLayout } from '@/core/onboarding/ui/StepLayout';
import { useTheme } from '@/core/theme';
import { Button, Text } from '@/core/ui';
import { planPreviewCopy } from '@/product/config/resultCopy';
import { parseQuizProfile } from '@/product/domain/answers';
import { formatDecimal } from '@/product/domain/calc';
import { buildPlan } from '@/product/domain/plan';
import { computeTargets, targetCurve } from '@/product/domain/target';

const PREVIEW_DAYS = 3;

/** "Your 30-day plan to win back X hours a week": first three tasks + the projected curve. */
export function PlanPreviewStep({ answers, next }: CustomStepProps) {
  const { colors, radii, spacing } = useTheme();
  const profile = useMemo(() => parseQuizProfile(answers), [answers]);
  const targets = useMemo(() => computeTargets(profile.dailyHours, profile.commitment), [profile]);
  const curve = useMemo(
    () => targetCurve(profile.dailyHours, targets.dayThirtyHours),
    [profile, targets],
  );
  const plan = useMemo(() => buildPlan(profile).slice(0, PREVIEW_DAYS), [profile]);

  const hoursText = formatDecimal(targets.hoursWonPerWeek);
  const hoursLabel = `${hoursText} ${
    hoursText === '1' ? planPreviewCopy.hoursUnitOne : planPreviewCopy.hoursUnitMany
  }`;
  const from = formatDecimal(profile.dailyHours);
  const to = formatDecimal(targets.dayThirtyHours);

  return (
    <StepLayout
      title={fillTemplate(planPreviewCopy.headline, { hours: hoursLabel })}
      footer={<Button label={planPreviewCopy.cta} onPress={next} testID="step-cta" />}
    >
      <View style={{ gap: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <LineChart
            values={curve}
            height={84}
            yMax={profile.dailyHours}
            accessibilityLabel={fillTemplate(planPreviewCopy.chartLabel, { from, to })}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant="caption" color="textMuted">
              {fillTemplate(planPreviewCopy.chartToday, { hours: from })}
            </Text>
            <Text variant="caption" color="accent">
              {fillTemplate(planPreviewCopy.chartDay30, { hours: to })}
            </Text>
          </View>
        </View>

        <View style={{ gap: spacing.sm }}>
          {plan.map((day) => (
            <View
              key={day.day}
              testID={`plan-day-${day.day}`}
              style={{
                flexDirection: 'row',
                gap: spacing.md,
                alignItems: 'center',
                padding: spacing.sm,
                paddingHorizontal: spacing.md,
                borderRadius: radii.md,
                backgroundColor: colors.surface,
              }}
            >
              <Text variant="caption" color="accent" style={{ width: 44 }}>
                {fillTemplate(planPreviewCopy.dayLabel, { day: day.day })}
              </Text>
              <Text
                variant="bodyStrong"
                numberOfLines={2}
                style={{ flex: 1, fontSize: 14, lineHeight: 18 }}
              >
                {day.title}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </StepLayout>
  );
}
