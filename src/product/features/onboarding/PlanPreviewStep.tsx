import { useMemo } from 'react';
import { View } from 'react-native';

import { LineChart } from '@/core/charts';
import { fillTemplate } from '@/core/config';
import type { CustomStepProps } from '@/core/onboarding';
import { StepLayout } from '@/core/onboarding/ui/StepLayout';
import { useTheme } from '@/core/theme';
import { Button, Reveal, Text } from '@/core/ui';
import { appNow } from '@/product/clock';
import { planPreviewCopy } from '@/product/config/resultCopy';
import { parseQuizProfile } from '@/product/domain/answers';
import { builtForLabels } from '@/product/domain/builtFor';
import { formatDecimal } from '@/product/domain/calc';
import { goalDateLabel } from '@/product/domain/format';
import { buildPlan } from '@/product/domain/plan';
import { computeTargets, targetCurve } from '@/product/domain/target';

const PREVIEW_DAYS = 3;

/** The user's own goal and date, the curve that gets there, and their real first three tasks. */
export function PlanPreviewStep({ answers, next }: CustomStepProps) {
  const { colors, radii, spacing } = useTheme();
  const profile = useMemo(() => parseQuizProfile(answers), [answers]);
  const targets = useMemo(() => computeTargets(profile.dailyHours, profile.commitment), [profile]);
  const curve = useMemo(
    () => targetCurve(profile.dailyHours, targets.dayThirtyHours),
    [profile, targets],
  );
  const plan = useMemo(() => buildPlan(profile), [profile]);
  const labels = useMemo(() => builtForLabels(answers), [answers]);
  const date = useMemo(() => goalDateLabel(appNow()), []);

  const hoursText = formatDecimal(targets.hoursWonPerWeek);
  const hoursLabel = `${hoursText} ${
    hoursText === '1' ? planPreviewCopy.hoursUnitOne : planPreviewCopy.hoursUnitMany
  }`;
  const from = formatDecimal(profile.dailyHours);
  const to = formatDecimal(targets.dayThirtyHours);

  return (
    <StepLayout
      title={fillTemplate(planPreviewCopy.headline, { from, to, date })}
      footer={<Button label={planPreviewCopy.cta} onPress={next} testID="step-cta" />}
    >
      <View style={{ gap: spacing.md }}>
        <Reveal style={{ gap: spacing.xs }}>
          <LineChart
            values={curve}
            height={56}
            yMax={profile.dailyHours}
            accessibilityLabel={fillTemplate(planPreviewCopy.chartLabel, { from, to })}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant="caption" color="textMuted">
              {fillTemplate(planPreviewCopy.chartToday, { hours: from })}
            </Text>
            <Text variant="caption" color="accent">
              {fillTemplate(planPreviewCopy.chartDay30, { hours: to, date })}
            </Text>
          </View>
          <Text variant="bodyStrong" testID="plan-per-week">
            {fillTemplate(planPreviewCopy.perWeek, { hours: hoursLabel })}
          </Text>
        </Reveal>

        {labels.length > 0 ? (
          <Reveal
            index={1}
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: spacing.xs,
            }}
          >
            <Text variant="caption" color="textMuted">
              {planPreviewCopy.builtFor}
            </Text>
            {labels.map((label) => (
              <View
                key={label}
                style={{
                  paddingVertical: 3,
                  paddingHorizontal: 10,
                  borderRadius: radii.pill,
                  backgroundColor: colors.accentMuted,
                }}
              >
                <Text variant="caption" color="accent">
                  {label}
                </Text>
              </View>
            ))}
          </Reveal>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          {plan.slice(0, PREVIEW_DAYS).map((day, index) => (
            <Reveal
              key={day.day}
              index={index + 2}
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
            </Reveal>
          ))}
          <Reveal index={5}>
            <Text variant="caption" color="textMuted" style={{ textAlign: 'center' }}>
              {fillTemplate(planPreviewCopy.more, { count: plan.length - PREVIEW_DAYS })}
            </Text>
          </Reveal>
        </View>
      </View>
    </StepLayout>
  );
}
