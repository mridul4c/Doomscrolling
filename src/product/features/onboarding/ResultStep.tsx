import { useEffect, useMemo } from 'react';
import { View } from 'react-native';

import { track } from '@/core/analytics';
import { fillTemplate } from '@/core/config';
import { haptics } from '@/core/haptics';
import { StepLayout } from '@/core/onboarding/ui/StepLayout';
import type { CustomStepProps } from '@/core/onboarding';
import { useTheme } from '@/core/theme';
import { Button, Text, useCountUp, useReduceMotion } from '@/core/ui';
import { resultCopy } from '@/product/config/resultCopy';
import { parseQuizProfile } from '@/product/domain/answers';
import {
  computeShockResult,
  formatDecimal,
  goalEquivalent,
  yearsBucket,
} from '@/product/domain/calc';

/** The shock number: years of remaining life on the phone, with a per-year and per-goal view. */
export function ResultStep({ answers, next }: CustomStepProps) {
  const { colors, radii, spacing } = useTheme();
  const profile = useMemo(() => parseQuizProfile(answers), [answers]);
  const result = useMemo(() => computeShockResult(profile), [profile]);
  const equivalent = useMemo(() => goalEquivalent(profile.dailyHours, profile.timeBack), [profile]);

  const reducedMotion = useReduceMotion();
  const shown = useCountUp(result.yearsOnPhone, 1400, !reducedMotion);
  const finalText = formatDecimal(result.yearsOnPhone);
  const unit = finalText === '1' ? resultCopy.unitOne : resultCopy.unitMany;

  useEffect(() => {
    // Self-reported only until M6; the exact figure never goes to analytics.
    track('result_viewed', {
      source: 'self_reported',
      years_bucket: yearsBucket(result.yearsOnPhone),
    });
    haptics.success();
    // Fire once per view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <StepLayout footer={<Button label={resultCopy.cta} onPress={next} testID="step-cta" />}>
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.sm }}>
        <Text variant="heading" color="textMuted">
          {resultCopy.lead}
        </Text>
        <View
          accessible
          accessibilityLabel={`${finalText} ${unit}`}
          style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.md }}
        >
          <Text variant="display" color="accent" testID="result-years">
            {formatDecimal(shown)}
          </Text>
          <Text variant="title">{unit}</Text>
        </View>
        <Text variant="heading">{resultCopy.tail}</Text>

        <View
          style={{
            marginTop: spacing.xl,
            gap: spacing.md,
            padding: spacing.lg,
            borderRadius: radii.lg,
            backgroundColor: colors.surface,
          }}
        >
          <Text variant="bodyStrong">
            {fillTemplate(resultCopy.perYear, { days: Math.round(result.daysPerYear) })}
          </Text>
          <Text color="textMuted">
            {fillTemplate(resultCopy.perGoal, { equivalent: equivalent.text })}
          </Text>
        </View>
        <Text variant="caption" color="textMuted" style={{ marginTop: spacing.sm }}>
          {resultCopy.finePrint}
        </Text>
      </View>
    </StepLayout>
  );
}
