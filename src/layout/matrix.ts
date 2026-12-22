// ABOUTME: Lays out every passport (rows) against every destination (columns), group by group.
// ABOUTME: Each country becomes the mark at the start of its row. The cells themselves are drawn on a canvas.
import type { CommunitySnapshot, Iso3 } from '../data/contract.ts';
import { isNarrow, TILE, type Box, type Placement } from './placement.ts';
import type { ArrowKey } from './pointing.ts';

export interface MatrixBlock {
  /** Position of the block's first country in the order. */
  first: number;
  count: number;
}

export interface MatrixPlan {
  placements: Placement[];
  order: Iso3[];
  /** One per group, and one for the countries in no group. */
  blocks: MatrixBlock[];
  /** Distance from the edge of the grid to each row, and to each column. */
  starts: number[];
  cell: number;
  left: number;
  top: number;
  side: number;
}

export interface Cell {
  row: number;
  column: number;
}

/** Gap between two groups, in pixels. */
const GROUP_GAP = 3;

export function layMatrix({ groups, ungrouped, order }: CommunitySnapshot, codes: Iso3[], box: Box): MatrixPlan {
  const narrow = isNarrow(box);
  const markWidth = narrow ? 7 : 12;
  const margin = narrow ? { left: 94, top: 12 } : { left: 200, top: 44 };
  const sizes = [...groups.map(({ members }) => members.length), ungrouped.length].filter((size) => size > 0);

  const side = Math.min(box.width - margin.left, box.height - margin.top);
  const cell = (side - GROUP_GAP * (sizes.length - 1)) / order.length;
  const blocks = sizes.map((count, i) => ({ first: sizes.slice(0, i).reduce((sum, size) => sum + size, 0), count }));
  const starts = blocks.flatMap(({ first, count }, block) =>
    Array.from({ length: count }, (_, i) => (first + i) * cell + block * GROUP_GAP),
  );
  const left = margin.left + (box.width - margin.left - side) / 2;
  const top = margin.top;

  const placements: Placement[] = [];
  order.forEach((iso3, row) => {
    placements[codes.indexOf(iso3)] = {
      x: left - 3 - markWidth / 2,
      y: top + starts[row] + cell / 2,
      scaleX: markWidth / TILE,
      scaleY: cell / TILE,
      tileness: 1,
      asDot: true,
    };
  });
  return { placements, order, blocks, starts, cell, left, top, side };
}

export function cellAt({ starts, left, top, side }: MatrixPlan, x: number, y: number): Cell | undefined {
  const [across, down] = [x - left, y - top];
  if (across < 0 || down < 0 || across > side || down > side) return undefined;
  const indexAt = (distance: number) => starts.findLastIndex((start) => start <= distance);
  return { row: indexAt(down), column: indexAt(across) };
}

export function moveCell({ row, column }: Cell, key: ArrowKey, count: number): Cell {
  const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[key];
  const within = (index: number) => Math.min(Math.max(index, 0), count - 1);
  return { row: within(row + step[0]), column: within(column + step[1]) };
}
