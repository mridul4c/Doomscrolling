import { barLayout } from './barLayout';

describe('barLayout', () => {
  const opts = { width: 100, height: 100, yMax: 10, gap: 10, padding: 0, stub: 4 };

  it('splits the width into equal bars with gaps', () => {
    const { bars } = barLayout([1, 2, 3], opts);
    // 3 bars, 2 gaps of 10 → each bar is 80 / 3 wide
    expect(bars.map((b) => b.x)).toEqual([0, 80 / 3 + 10, 2 * (80 / 3 + 10)]);
    expect(bars[0].width).toBeCloseTo(80 / 3);
  });

  it('draws taller bars for bigger values, all sitting on the same baseline', () => {
    const { bars } = barLayout([2, 5, 10], opts);
    expect(bars.map((b) => b.height)).toEqual([20, 50, 100]);
    for (const bar of bars) expect(bar.y + bar.height).toBe(100);
  });

  it('shows a short stub for a missing value', () => {
    const { bars } = barLayout([null, 5], opts);
    expect(bars[0]).toMatchObject({ hasValue: false, height: 4, y: 96 });
    expect(bars[1].hasValue).toBe(true);
  });

  it('keeps tiny values visible and clips values above the axis', () => {
    const { bars } = barLayout([0.01, 50], opts);
    expect(bars[0].height).toBe(4);
    expect(bars[1].height).toBe(100);
  });

  it('maps a value to its y, for guide lines', () => {
    const { yFor } = barLayout([1], opts);
    expect(yFor(0)).toBe(100);
    expect(yFor(5)).toBe(50);
    expect(yFor(10)).toBe(0);
    expect(yFor(99)).toBe(0);
  });

  it('returns nothing until measured', () => {
    expect(barLayout([1, 2], { ...opts, width: 0 }).bars).toEqual([]);
    expect(barLayout([], opts).bars).toEqual([]);
  });
});
