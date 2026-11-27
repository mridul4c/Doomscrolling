import { useMemo, useState } from 'react';
import {
  PanResponder,
  View,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from 'react-native';

import type { SliderStep } from '../../../config/onboarding';
import { haptics } from '../../../haptics';
import { useTheme } from '../../../theme/theme';
import { Button } from '../../../ui/Button';
import { Text } from '../../../ui/Text';
import { formatSliderValue, sliderLabel, snapSliderValue } from '../../engine';
import { StepLayout } from '../StepLayout';

const THUMB = 32;

export function SliderStepView({
  step,
  value,
  onChange,
  onContinue,
  continueLabel,
  onMeasure,
}: {
  step: SliderStep;
  value: number;
  onChange: (next: number) => void;
  onContinue: () => void;
  continueLabel: string;
  /** Provided by the app when it can measure the real value (Android usage access). */
  onMeasure?: () => Promise<number | null>;
}) {
  const { colors, radii, spacing } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const [measuring, setMeasuring] = useState(false);

  const ratio = (value - step.min) / (step.max - step.min);
  const usable = Math.max(0, trackWidth - THUMB);

  const set = (next: number) => {
    if (next === value) return;
    haptics.select();
    onChange(next);
  };

  const responder = useMemo(() => {
    const fromX = (x: number) => snapSliderValue(step, usable > 0 ? (x - THUMB / 2) / usable : 0);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      // Children ignore touches, so locationX is always relative to the track.
      onPanResponderGrant: (event) => set(fromX(event.nativeEvent.locationX)),
      onPanResponderMove: (event) => set(fromX(event.nativeEvent.locationX)),
    });
    // `set` closes over the current value; rebuild when it or the geometry changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, usable, value, onChange]);

  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    const delta = event.nativeEvent.actionName === 'increment' ? step.step : -step.step;
    set(Math.min(step.max, Math.max(step.min, value + delta)));
  };

  const measure = async () => {
    if (!onMeasure || measuring) return;
    setMeasuring(true);
    try {
      const measured = await onMeasure();
      if (measured !== null)
        onChange(snapSliderValue(step, (measured - step.min) / (step.max - step.min)));
    } finally {
      setMeasuring(false);
    }
  };

  const label = sliderLabel(step, value);

  return (
    <StepLayout
      title={step.title}
      subtitle={step.subtitle}
      footer={<Button label={continueLabel} onPress={onContinue} testID="step-cta" />}
    >
      <View style={{ flex: 1, justifyContent: 'center', gap: spacing.xxl }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            justifyContent: 'center',
            gap: spacing.sm,
          }}
        >
          <Text variant="display" testID="slider-value">
            {label}
          </Text>
          <Text variant="heading" color="textMuted">
            {step.unit}
          </Text>
        </View>

        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={step.title}
          accessibilityValue={{ text: `${label} ${step.unit}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={onAccessibilityAction}
          testID="slider"
          onLayout={(event: LayoutChangeEvent) => setTrackWidth(event.nativeEvent.layout.width)}
          style={{ height: 56, justifyContent: 'center' }}
          {...responder.panHandlers}
        >
          <View
            pointerEvents="none"
            style={{ height: 8, borderRadius: radii.pill, backgroundColor: colors.surfaceRaised }}
          >
            <View
              style={{
                width: THUMB / 2 + ratio * usable,
                height: 8,
                borderRadius: radii.pill,
                backgroundColor: colors.accent,
              }}
            />
          </View>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: ratio * usable,
              width: THUMB,
              height: THUMB,
              borderRadius: THUMB / 2,
              backgroundColor: colors.text,
              borderWidth: 4,
              borderColor: colors.accent,
            }}
          />
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text variant="caption" color="textMuted">
            {formatSliderValue(step.min)} {step.unit}
          </Text>
          <Text variant="caption" color="textMuted">
            {step.maxLabel ?? formatSliderValue(step.max)} {step.unit}
          </Text>
        </View>

        {onMeasure && step.measureLabel ? (
          <Button
            variant="secondary"
            label={step.measureLabel}
            onPress={measure}
            disabled={measuring}
            testID="slider-measure"
          />
        ) : null}
      </View>
    </StepLayout>
  );
}
