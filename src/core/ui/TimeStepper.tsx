import { Pressable, View } from 'react-native';

import { haptics } from '../haptics';
import { formatClock, stepClock, clockToMinutes, type ClockTime } from '../time';
import { useTheme } from '../theme/theme';
import { Text } from './Text';

export type TimeStepperProps = {
  label: string;
  value: ClockTime;
  min: ClockTime;
  max: ClockTime;
  stepMinutes: number;
  use24Hour: boolean;
  onChange: (next: ClockTime) => void;
  earlierLabel: string;
  laterLabel: string;
  testID?: string;
};

/** Picks a time of day with − / + buttons: no date-picker dependency, big touch targets. */
export function TimeStepper({
  label,
  value,
  min,
  max,
  stepMinutes,
  use24Hour,
  onChange,
  earlierLabel,
  laterLabel,
  testID,
}: TimeStepperProps) {
  const { colors, layout, radii, spacing } = useTheme();
  const atMin = clockToMinutes(value) <= clockToMinutes(min);
  const atMax = clockToMinutes(value) >= clockToMinutes(max);

  const button = (
    sign: '−' | '+',
    disabled: boolean,
    onPress: () => void,
    a11y: string,
    id: string,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${a11y}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      testID={id}
      hitSlop={4}
      style={{
        width: layout.minTouchTarget,
        height: layout.minTouchTarget,
        borderRadius: radii.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.surfaceRaised,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Text variant="heading" accessibilityElementsHidden importantForAccessibility="no">
        {sign}
      </Text>
    </Pressable>
  );

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }} testID={testID}>
      <Text style={{ flex: 1 }}>{label}</Text>
      {button(
        '−',
        atMin,
        () => onChange(stepClock(value, -stepMinutes, min, max)),
        earlierLabel,
        `${testID}-earlier`,
      )}
      <Text
        variant="bodyStrong"
        style={{ minWidth: 76, textAlign: 'center' }}
        accessibilityLiveRegion="polite"
        testID={`${testID}-value`}
      >
        {formatClock(value, use24Hour)}
      </Text>
      {button(
        '+',
        atMax,
        () => onChange(stepClock(value, stepMinutes, min, max)),
        laterLabel,
        `${testID}-later`,
      )}
    </View>
  );
}
