import { useMemo, useState } from 'react';
import {
  PanResponder,
  View,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from 'react-native';

import {
  formatSliderValue,
  sliderLabel,
  snapSliderValue,
  type SliderRange,
} from '../onboarding/engine';
import { haptics } from '../haptics';
import { useTheme } from '../theme/theme';
import { Text } from './Text';

const THUMB = 32;

export type SliderProps = SliderRange & {
  value: number;
  onChange: (next: number) => void;
  unit: string;
  /** Read out by screen readers. */
  accessibilityLabel: string;
  /** "display" is the hero size used in onboarding; "numeral" is a compact size. */
  valueSize?: 'display' | 'numeral';
};

/** A big-number slider: drag, tap, or use the screen reader's increment / decrement actions. */
export function Slider({
  min,
  max,
  step,
  maxLabel,
  value,
  onChange,
  unit,
  accessibilityLabel,
  valueSize = 'display',
}: SliderProps) {
  const { colors, radii, spacing } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const range: SliderRange = { min, max, step, maxLabel };

  const ratio = (value - min) / (max - min);
  const usable = Math.max(0, trackWidth - THUMB);

  const set = (next: number) => {
    if (next === value) return;
    haptics.select();
    onChange(next);
  };

  const responder = useMemo(() => {
    const fromX = (x: number) =>
      snapSliderValue({ min, max, step }, usable > 0 ? (x - THUMB / 2) / usable : 0);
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
  }, [min, max, step, usable, value, onChange]);

  const onAccessibilityAction = (event: AccessibilityActionEvent) => {
    const delta = event.nativeEvent.actionName === 'increment' ? step : -step;
    set(Math.min(max, Math.max(min, value + delta)));
  };

  const label = sliderLabel(range, value);

  return (
    <View style={{ gap: spacing.xxl }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          justifyContent: 'center',
          gap: spacing.sm,
        }}
      >
        <Text variant={valueSize} testID="slider-value">
          {label}
        </Text>
        <Text variant="heading" color="textMuted">
          {unit}
        </Text>
      </View>

      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: `${label} ${unit}` }}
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
          {formatSliderValue(min)} {unit}
        </Text>
        <Text variant="caption" color="textMuted">
          {maxLabel ?? formatSliderValue(max)} {unit}
        </Text>
      </View>
    </View>
  );
}
