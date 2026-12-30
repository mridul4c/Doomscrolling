/** A run of units in one colour, e.g. 7.6 years lost. */
export type GridSegment = { value: number; color: string };
/** Part of one cell: from `start` to `end` (0–1 of the cell's width). */
export type CellSpan = { start: number; end: number; color: string };

/**
 * Lays segments end to end over `total` units, one cell per unit, and returns what each cell shows.
 * 12.6 years over a 50.5-year life gives 51 cells: 12 full, one 60% full, and the rest empty.
 */
export function gridCells(total: number, segments: GridSegment[]): CellSpan[][] {
  const count = Math.max(0, Math.ceil(total));
  const cells: CellSpan[][] = Array.from({ length: count }, () => []);
  let cursor = 0;
  for (const { value, color } of segments) {
    const from = cursor;
    const to = Math.min(count, cursor + Math.max(0, value));
    cursor = to;
    for (let i = Math.floor(from); i < Math.min(count, Math.ceil(to)); i++) {
      const start = Math.max(0, from - i);
      const end = Math.min(1, to - i);
      if (end - start > 0.001) cells[i].push({ start, end, color });
    }
  }
  return cells;
}
