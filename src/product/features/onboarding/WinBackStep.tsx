import { useEffect, useMemo } from 'react';
import { View } from 'react-native';

import { UnitGrid } from '@/core/charts';
import { fillTemplate } from '@/core/config';
import { haptics } from '@/core/haptics';
import type { CustomStepProps } from '@/core/onboarding';
import { StepLayout } from '@/core/onboarding/ui/StepLayout';
import { useTheme } from '@/core/theme';
import { Button, Reveal, Text, useCountUp, useReduceMotion } from '@/core/ui';
import { winBackCopy } from '@/product/config/resultCopy';
import { parseQuizProfile } from '@/product/domain/answers';
import { computeReclaimed, computeShockResult, formatDecimal } from '@/product/domain/calc';
import { formatSpan } from '@/product/domain/format';
import { computeTargets } from '@/product/domain/target';

import { SpanHeadline } from './SpanHeadline';

const COUNT_MS = 1400;

/** The same years as the result, with the user's own goal applied: loss first, then what is possible. */
export function WinBackStep({ answers, next }: CustomStepProps) {
  const { colors, radii, spacing } = useTheme();
  const profile = useMemo(() => parseQuizProfile(answers), [answers]);
  const result = useMemo(() => computeShockResult(profile), [profile]);
  const goalHours = computeTargets(profile.dailyHours, profile.commitment).dayThirtyHours;
  const reclaimed = useMemo(
    () => computeReclaimed({ ...profile, goalHours }),
    [profile, goalHours],
  );
  const span = formatSpan(reclaimed.years);

  const reducedMotion = useReduceMotion();
  const progress = useCountUp(1, COUNT_MS, !reducedMotion);

  useEffect(() => {
    const timer = setTimeout(() => haptics.success(), COUNT_MS);
    return () => clearTimeout(timer);
  }, []);

  const wonBack = reclaimed.years * progress;

  return (
    <StepLayout footer={<Button label={winBackCopy.cta} onPress={next} testID="step-cta" />}>
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }}>
        <SpanHeadline
          lead={winBackCopy.lead}
          tail={fillTemplate(winBackCopy.tail, { goal: formatDecimal(goalHours) })}
          span={span}
          shown={span.amount * progress}
          color="accent"
          testID="win-back-years"
        />
        <View style={{ gap: spacing.md }}>
          <UnitGrid
            total={result.remainingYears}
            segments={[
              { value: result.yearsOnPhone - wonBack, color: colors.danger },
              { value: wonBack, color: colors.accent },
            ]}
            accessibilityLabel={fillTemplate(winBackCopy.gridA11y, {
              value: span.value,
              unit: span.unit,
            })}
          />
          <View style={{ flexDirection: 'row', gap: spacing.lg }}>
            <Legend color={colors.accent} label={winBackCopy.legendBack} />
            <Legend color={colors.danger} label={winBackCopy.legendPhone} />
          </View>
        </View>
        <Reveal
          delayMs={reducedMotion ? 0 : COUNT_MS}
          style={{
            padding: spacing.lg,
            borderRadius: radii.lg,
            backgroundColor: colors.accentMuted,
          }}
        >
          <Text variant="bodyStrong" testID="win-back-equivalent">
            {fillTemplate(winBackCopy.perYear, {
              days: Math.round(reclaimed.daysPerYear),
              equivalent: reclaimed.equivalent.text,
            })}
          </Text>
        </Reveal>
      </View>
    </StepLayout>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: color }} />
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
    </View>
  );
}
