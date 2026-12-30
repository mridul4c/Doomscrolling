import { useState } from 'react';
import { View } from 'react-native';

import type { SliderStep } from '../../../config/onboarding';
import { useTheme } from '../../../theme/theme';
import { Button } from '../../../ui/Button';
import { Slider } from '../../../ui/Slider';
import { Text } from '../../../ui/Text';
import { sliderInsight, snapSliderValue, type MeasureResult } from '../../engine';
import { StepLayout } from '../StepLayout';

export function SliderStepView({
  step,
  value,
  onChange,
  onContinue,
  continueLabel,
  onMeasure,
  onMeasured,
}: {
  step: SliderStep;
  value: number;
  onChange: (next: number) => void;
  onContinue: () => void;
  continueLabel: string;
  /** Provided by the app when it can measure the real value (Android usage access). */
  onMeasure?: () => Promise<MeasureResult>;
  /** Called with the snapped value when it came from the phone rather than from the user. */
  onMeasured?: (value: number) => void;
}) {
  const { spacing } = useTheme();
  const [measuring, setMeasuring] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const insight = sliderInsight(step, value);

  const measure = async () => {
    if (!onMeasure || measuring) return;
    setMeasuring(true);
    setNote(null);
    try {
      const result = await onMeasure();
      if (result.value !== null) {
        const snapped = snapSliderValue(step, (result.value - step.min) / (step.max - step.min));
        onChange(snapped);
        onMeasured?.(snapped);
      }
      setNote(result.note ?? null);
    } finally {
      setMeasuring(false);
    }
  };

  return (
    <StepLayout
      title={step.title}
      subtitle={step.subtitle}
      footer={<Button label={continueLabel} onPress={onContinue} testID="step-cta" />}
    >
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.xl }}>
        <Slider
          min={step.min}
          max={step.max}
          step={step.step}
          maxLabel={step.maxLabel}
          unit={step.unit}
          value={value}
          onChange={onChange}
          accessibilityLabel={step.title}
        />
        {insight ? (
          <Text
            variant="bodyStrong"
            color="accent"
            style={{ textAlign: 'center' }}
            testID="slider-insight"
          >
            {insight}
          </Text>
        ) : null}
        {onMeasure && step.measureLabel ? (
          <Button
            variant="secondary"
            label={step.measureLabel}
            onPress={measure}
            disabled={measuring}
            testID="slider-measure"
          />
        ) : null}
        {note ? (
          <Text
            variant="caption"
            color="textMuted"
            style={{ textAlign: 'center' }}
            testID="slider-measure-note"
          >
            {note}
          </Text>
        ) : null}
      </View>
    </StepLayout>
  );
}
