import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '../theme/theme';

export type GlowProps = {
  tone?: 'accent' | 'danger';
  /** 0–1. Keep it low: it is atmosphere, not decoration. */
  strength?: number;
};

/** A soft light behind the top of the screen. Purely visual: ignores touches and screen readers. */
export function Glow({ tone = 'accent', strength = 0.16 }: GlowProps) {
  const { colors } = useTheme();
  const id = `glow-${tone}`;
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="0%" rx="90%" ry="55%" fx="50%" fy="0%">
            <Stop offset="0" stopColor={colors[tone]} stopOpacity={strength} />
            <Stop offset="1" stopColor={colors[tone]} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
