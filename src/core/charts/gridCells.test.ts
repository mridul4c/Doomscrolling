import { gridCells } from './gridCells';

const filled = (cells: ReturnType<typeof gridCells>) =>
  cells.map((spans) => spans.reduce((sum, s) => sum + (s.end - s.start), 0));

describe('gridCells', () => {
  it('uses one cell per unit, rounding the total up', () => {
    expect(gridCells(50.5, [])).toHaveLength(51);
    expect(gridCells(0, [])).toEqual([]);
  });

  it('fills whole cells, then a part of one', () => {
    const fill = filled(gridCells(5, [{ value: 2.6, color: 'red' }]));
    expect(fill[0]).toBe(1);
    expect(fill[1]).toBe(1);
    expect(fill[2]).toBeCloseTo(0.6);
    expect(fill.slice(3)).toEqual([0, 0]);
  });

  it('lays segments end to end, sharing the cell where they meet', () => {
    const cells = gridCells(4, [
      { value: 1.5, color: 'red' },
      { value: 1, color: 'green' },
    ]);
    expect(cells[1]).toEqual([
      { start: 0, end: 0.5, color: 'red' },
      { start: 0.5, end: 1, color: 'green' },
    ]);
    expect(cells[2]).toEqual([{ start: 0, end: 0.5, color: 'green' }]);
  });

  it('never overflows the grid and ignores negative values', () => {
    expect(filled(gridCells(2, [{ value: 9, color: 'red' }]))).toEqual([1, 1]);
    expect(filled(gridCells(2, [{ value: -1, color: 'red' }]))).toEqual([0, 0]);
  });
});
