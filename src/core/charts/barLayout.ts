export type BarGeometry = {
  x: number;
  y: number;
  width: number;
  height: number;
  /** False for days with no data: drawn as a short stub instead of a bar. */
  hasValue: boolean;
};

export type BarLayoutOptions = {
  width: number;
  height: number;
  /** Top of the y axis (values above it are clipped to it). */
  yMax: number;
  gap?: number;
  /** Height of the stub drawn for a missing value. */
  stub?: number;
  padding?: number;
};

/** Pure: turns values (null = no data) into bar rectangles and a value→y mapper. */
export function barLayout(
  values: (number | null)[],
  { width, height, yMax, gap = 10, stub = 4, padding = 2 }: BarLayoutOptions,
): { bars: BarGeometry[]; yFor: (value: number) => number } {
  const innerH = Math.max(0, height - padding * 2);
  const yFor = (value: number) => {
    const clamped = Math.min(yMax, Math.max(0, value));
    return padding + innerH - (clamped / (yMax || 1)) * innerH;
  };
  if (values.length === 0 || width <= 0 || height <= 0) return { bars: [], yFor };

  const barWidth = Math.max(0, (width - gap * (values.length - 1)) / values.length);
  const baseline = padding + innerH;
  const bars = values.map((value, i) => {
    const x = i * (barWidth + gap);
    if (value === null)
      return { x, y: baseline - stub, width: barWidth, height: stub, hasValue: false };
    const y = yFor(value);
    // A real bar is never shorter than the stub, so tiny values stay visible.
    const h = Math.max(stub, baseline - y);
    return { x, y: baseline - h, width: barWidth, height: h, hasValue: true };
  });
  return { bars, yFor };
}
