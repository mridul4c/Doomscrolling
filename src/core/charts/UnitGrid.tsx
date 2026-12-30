import { memo, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';

import { useTheme } from '../theme/theme';
import { gridCells, type CellSpan, type GridSegment } from './gridCells';

const Cell = memo(function Cell({
  size,
  spans,
  empty,
}: {
  size: number;
  /** Serialised so the memo can compare by value while a number is counting up. */
  spans: string;
  empty: string;
}) {
  const parsed = JSON.parse(spans) as CellSpan[];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        backgroundColor: empty,
        overflow: 'hidden',
      }}
    >
      {parsed.map((span, index) => (
        <View
          key={index}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: span.start * size,
            width: (span.end - span.start) * size,
            backgroundColor: span.color,
          }}
        />
      ))}
    </View>
  );
});

export type UnitGridProps = {
  /** How many units there are, e.g. years left. One cell each. */
  total: number;
  segments: GridSegment[];
  columns?: number;
  gap?: number;
  /** Cells never grow past this, so a short grid does not become a row of giant squares. */
  maxCell?: number;
  /** Screen readers cannot see the drawing, so describe it. */
  accessibilityLabel: string;
};

/** "Your life in years": one square per unit, with runs of them coloured in. */
export function UnitGrid({
  total,
  segments,
  columns = 13,
  gap = 5,
  maxCell = 26,
  accessibilityLabel,
}: UnitGridProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const size =
    width > 0 ? Math.min(maxCell, Math.floor((width - gap * (columns - 1)) / columns)) : 0;
  const cells = gridCells(total, segments);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}
      testID="unit-grid"
    >
      {size > 0
        ? cells.map((spans, index) => (
            <Cell
              key={index}
              size={size}
              empty={colors.surfaceRaised}
              spans={JSON.stringify(
                spans.map((s) => ({
                  start: Math.round(s.start * 20) / 20,
                  end: Math.round(s.end * 20) / 20,
                  color: s.color,
                })),
              )}
            />
          ))
        : null}
    </View>
  );
}
