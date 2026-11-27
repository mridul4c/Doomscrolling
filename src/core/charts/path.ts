export type ChartPoint = { x: number; y: number };

export type LinePaths = { line: string; area: string; points: ChartPoint[] };

export type LinePathOptions = {
  width: number;
  height: number;
  /** Inner padding so the stroke and end dots are not clipped. */
  padding?: number;
  /** Fixed y-axis bounds. Defaults to 0..max(values) so a falling line visibly falls. */
  yMin?: number;
  yMax?: number;
};

/** Pure: turns values into SVG path strings (`line` stroke, `area` fill down to the baseline). */
export function buildLinePath(values: number[], options: LinePathOptions): LinePaths {
  const { width, height, padding = 6 } = options;
  if (values.length === 0 || width <= 0 || height <= 0) return { line: '', area: '', points: [] };

  const yMin = options.yMin ?? 0;
  const yMax = options.yMax ?? Math.max(...values, yMin + 1);
  const span = yMax - yMin || 1;
  const innerW = Math.max(0, width - padding * 2);
  const innerH = Math.max(0, height - padding * 2);

  const points = values.map((value, i) => ({
    x: padding + (values.length === 1 ? 0 : (i / (values.length - 1)) * innerW),
    y: padding + innerH - ((Math.min(yMax, Math.max(yMin, value)) - yMin) / span) * innerH,
  }));

  const round = (n: number) => Math.round(n * 100) / 100;
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${round(p.x)} ${round(p.y)}`).join(' ');
  const last = points[points.length - 1];
  const first = points[0];
  const baseline = round(padding + innerH);
  const area = `${line} L${round(last.x)} ${baseline} L${round(first.x)} ${baseline} Z`;
  return { line, area, points };
}
