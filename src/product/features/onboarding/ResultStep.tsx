import { useEffect, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { track } from '@/core/analytics';
import { UnitGrid } from '@/core/charts';
import { fillTemplate } from '@/core/config';
import { haptics } from '@/core/haptics';
import { StepLayout } from '@/core/onboarding/ui/StepLayout';
import { MEASURED, sourceKey, type CustomStepProps } from '@/core/onboarding';
import { useTheme } from '@/core/theme';
import { Button, Reveal, Text, useCountUp, useReduceMotion } from '@/core/ui';
import { STEP } from '@/product/config/ids';
import { resultCopy } from '@/product/config/resultCopy';
import { parseQuizProfile } from '@/product/domain/answers';
import { computeShockResult, yearsBucket } from '@/product/domain/calc';
import { formatSpan } from '@/product/domain/format';

import { ShareResult } from './ShareResult';
import { SpanHeadline } from './SpanHeadline';

const COUNT_MS = 1600;

/** The cost: years of the user's own remaining life, drawn one square per year. */
export function ResultStep({ answers, next }: CustomStepProps) {
  const { colors, spacing } = useTheme();
  const profile = useMemo(() => parseQuizProfile(answers), [answers]);
  const result = useMemo(() => computeShockResult(profile), [profile]);
  const span = formatSpan(result.yearsOnPhone);

  const reducedMotion = useReduceMotion();
  const progress = useCountUp(1, COUNT_MS, !reducedMotion);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    // The exact figure never goes to analytics, and nothing at all if the phone measured it.
    track(
      'result_viewed',
      answers[sourceKey(STEP.screenTime)] === MEASURED
        ? { source: 'measured' }
        : { source: 'self_reported', years_bucket: yearsBucket(result.yearsOnPhone) },
    );
    const timer = setTimeout(() => haptics.success(), COUNT_MS);
    return () => clearTimeout(timer);
    // Fire once per view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // While the share card is open, Android back closes it instead of leaving the step.
  useEffect(() => {
    if (!sharing) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setSharing(false);
      return true;
    });
    return () => subscription.remove();
  }, [sharing]);

  return (
    <View style={{ flex: 1 }}>
      <StepLayout
        footer={
          <View style={{ gap: spacing.xs }}>
            <Button label={resultCopy.cta} onPress={next} testID="step-cta" />
            <Button
              variant="ghost"
              label={resultCopy.share}
              onPress={() => setSharing(true)}
              testID="result-share"
              style={{ minHeight: 44 }}
            />
          </View>
        }
      >
        <View style={{ flex: 1, justifyContent: 'center', gap: spacing.lg }}>
          <SpanHeadline
            lead={resultCopy.lead}
            tail={resultCopy.tail}
            span={span}
            shown={span.amount * progress}
            color="danger"
            testID="result-years"
          />
          <View style={{ gap: spacing.sm }}>
            <UnitGrid
              total={result.remainingYears}
              segments={[{ value: result.yearsOnPhone * progress, color: colors.danger }]}
              accessibilityLabel={fillTemplate(resultCopy.gridA11y, {
                total: Math.round(result.remainingYears),
                value: span.value,
                unit: span.unit,
              })}
            />
            <Text variant="caption" color="textMuted">
              {resultCopy.gridLabel}
            </Text>
          </View>
          <Reveal delayMs={reducedMotion ? 0 : COUNT_MS}>
            <Text variant="bodyStrong" testID="result-per-year">
              {fillTemplate(resultCopy.perYear, { days: Math.round(result.daysPerYear) })}
            </Text>
            <Text variant="caption" color="textMuted">
              {resultCopy.finePrint}
            </Text>
          </Reveal>
        </View>
      </StepLayout>
      {sharing ? (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]}
          accessibilityViewIsModal
          testID="share-overlay"
        >
          <ShareResult answers={answers} onClose={() => setSharing(false)} />
        </View>
      ) : null}
    </View>
  );
}
