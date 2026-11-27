import { buildLinePath } from './path';

describe('buildLinePath', () => {
  it('returns empty paths without data or size', () => {
    expect(buildLinePath([], { width: 100, height: 50 })).toEqual({
      line: '',
      area: '',
      points: [],
    });
    expect(buildLinePath([1, 2], { width: 0, height: 50 }).line).toBe('');
  });

  it('maps a falling series from top-left to bottom-right', () => {
    const { points } = buildLinePath([10, 5, 0], { width: 106, height: 56, padding: 3 });
    expect(points[0]).toEqual({ x: 3, y: 3 });
    expect(points[2]).toEqual({ x: 103, y: 53 });
    expect(points[1].y).toBeCloseTo(28);
  });

  it('honours fixed y bounds and clamps values outside them', () => {
    const { points } = buildLinePath([20, -5], {
      width: 100,
      height: 100,
      padding: 0,
      yMin: 0,
      yMax: 10,
    });
    expect(points[0].y).toBe(0);
    expect(points[1].y).toBe(100);
  });

  it('closes the area down to the baseline', () => {
    const { line, area } = buildLinePath([2, 1], { width: 100, height: 50, padding: 5 });
    expect(line.startsWith('M5 ')).toBe(true);
    expect(area.endsWith('Z')).toBe(true);
    expect(area).toContain('L95 45 L5 45');
  });

  it('handles a single value', () => {
    expect(buildLinePath([3], { width: 100, height: 50 }).points).toHaveLength(1);
  });
});
