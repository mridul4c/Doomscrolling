import { useMemo, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import { useTheme } from '../theme/theme';
import type { ColorToken } from '../theme/tokens';
import { Text } from '../ui/Text';
import { barLayout } from './barLayout';

export type BarDatum = { label: string; value: number | null; highlight?: boolean };
export type ReferenceLine = { value: number; color: ColorToken };

export type BarChartProps = {
  bars: BarDatum[];
  yMax: number;
  height?: number;
  /** Horizontal guide lines, e.g. the baseline and today's target. */
  references?: ReferenceLine[];
  accessibilityLabel: string;
};

/** Simple bar chart with an axis-free look: bars, guide lines and a label under each bar. */
export function BarChart({
  bars,
  yMax,
  height = 140,
  references = [],
  accessibilityLabel,
}: BarChartProps) {
  const { colors, radii, spacing } = useTheme();
  const [width, setWidth] = useState(0);
  const layout = useMemo(
    () =>
      barLayout(
        bars.map((b) => b.value),
        { width, height, yMax },
      ),
    [bars, width, height, yMax],
  );

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={{ gap: spacing.xs }}
    >
      <View style={{ height }}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            {references.map((ref) => (
              <Line
                key={`${ref.color}-${ref.value}`}
                x1={0}
                x2={width}
                y1={layout.yFor(ref.value)}
                y2={layout.yFor(ref.value)}
                stroke={colors[ref.color]}
                strokeWidth={1.5}
                strokeDasharray="5 5"
                opacity={0.9}
              />
            ))}
            {layout.bars.map((bar, i) => (
              <Rect
                key={bars[i].label + i}
                x={bar.x}
                y={bar.y}
                width={bar.width}
                height={bar.height}
                rx={Math.min(radii.sm, bar.width / 2)}
                fill={
                  !bar.hasValue
                    ? colors.surfaceRaised
                    : bars[i].highlight
                      ? colors.accent
                      : colors.textMuted
                }
                opacity={bar.hasValue && !bars[i].highlight ? 0.55 : 1}
              />
            ))}
          </Svg>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {bars.map((bar, i) => (
          <Text
            key={bar.label + i}
            variant="caption"
            color={bar.highlight ? 'accent' : 'textMuted'}
            style={{ flex: 1, textAlign: 'center', fontSize: 12, lineHeight: 16 }}
          >
            {bar.label}
          </Text>
        ))}
      </View>
    </View>
  );
}
