import { useMemo, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '../theme/theme';
import { buildLinePath } from './path';

export type LineChartProps = {
  values: number[];
  height?: number;
  yMin?: number;
  yMax?: number;
  /** Screen readers cannot see the drawing, so describe it. */
  accessibilityLabel: string;
};

export function LineChart({
  values,
  height = 120,
  yMin,
  yMax,
  accessibilityLabel,
}: LineChartProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);

  const paths = useMemo(
    () => buildLinePath(values, { width, height, yMin, yMax }),
    [values, width, height, yMin, yMax],
  );
  const first = paths.points[0];
  const last = paths.points[paths.points.length - 1];

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={{ height }}
    >
      {width > 0 && paths.line ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.accent} stopOpacity={0.28} />
              <Stop offset="1" stopColor={colors.accent} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={paths.area} fill="url(#area)" />
          <Path
            d={paths.line}
            stroke={colors.accent}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {first ? <Circle cx={first.x} cy={first.y} r={5} fill={colors.textMuted} /> : null}
          {last ? <Circle cx={last.x} cy={last.y} r={6} fill={colors.accent} /> : null}
        </Svg>
      ) : null}
    </View>
  );
}
