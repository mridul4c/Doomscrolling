import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '../theme/theme';
import { Text } from './Text';

export type ScoreRingProps = {
  /** 0–100, or null when there is nothing to score yet. */
  score: number | null;
  size?: number;
  label: string;
  /** Screen-reader text, e.g. "Phone score 82 out of 100". */
  accessibilityLabel: string;
};

/** Progress ring with the score in the middle. */
export function ScoreRing({ score, size = 148, label, accessibilityLabel }: ScoreRingProps) {
  const { colors } = useTheme();
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const fraction = score === null ? 0 : Math.min(1, Math.max(0, score / 100));
  const color =
    score === null
      ? colors.border
      : score >= 70
        ? colors.accent
        : score >= 40
          ? colors.warning
          : colors.danger;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={score === null ? undefined : { min: 0, max: 100, now: score }}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      testID="score-ring"
    >
      <Svg
        width={size}
        height={size}
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.surfaceRaised}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference * fraction} ${circumference}`}
        />
      </Svg>
      <Text
        variant="numeral"
        testID="score-value"
        accessibilityElementsHidden
        style={{ fontSize: size * 0.36, lineHeight: size * 0.4 }}
      >
        {score === null ? '–' : String(score)}
      </Text>
      <Text
        variant="caption"
        color="textMuted"
        accessibilityElementsHidden
        style={{ fontSize: Math.max(10, size * 0.095), lineHeight: Math.max(12, size * 0.12) }}
      >
        {label}
      </Text>
    </View>
  );
}
