// ABOUTME: Tests the grid of every passport against every destination: its order, its blocks and its cells.
// ABOUTME: A cell must be found from a point on the screen and from the arrow keys.
import { describe, expect, it } from 'vitest';
import { Dataset } from '../../src/data/dataset.ts';
import { cellAt, layMatrix, moveCell } from '../../src/layout/matrix.ts';
import { TILE } from '../../src/layout/placement.ts';
import { communities, countries, findings, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const found = data.communities('latest')!;
const boxes = [
  { width: 950, height: 800 },
  { width: 374, height: 440 },
  { width: 344, height: 380 },
];

describe('Dataset.doorShares', () => {
  it('matches the finding the story quotes', () => {
    const { groups, shares } = findings['group-door-shares'].detail as { groups: string[]; shares: number[][] };
    const blocks = data.doorShares('latest');
    expect(blocks.map(({ id }) => id)).toEqual(groups);
    blocks.forEach((block, i) => block.shares.forEach((share, j) => expect(share).toBeCloseTo(shares[i][j], 0)));
  });
});

describe.each(boxes)('layMatrix at $width px', (box) => {
  const plan = layMatrix(found, data.codes, box);

  it('lists every country once, group by group', () => {
    expect([...plan.order].sort()).toEqual([...data.codes].sort());
    expect(plan.blocks.map((block) => block.count)).toEqual([...found.groups.map((group) => group.members.length), found.ungrouped.length]);
  });

  it('is square and fits the box with its row marks', () => {
    expect(plan.left + plan.side).toBeLessThanOrEqual(box.width + 0.01);
    expect(plan.top + plan.side).toBeLessThanOrEqual(box.height + 0.01);
    const lefts = plan.placements.map((place) => place.x - (place.scaleX * TILE) / 2);
    expect(Math.min(...lefts)).toBeGreaterThanOrEqual(0);
  });

  it('puts each country’s mark at the start of its row', () => {
    plan.order.forEach((iso3, row) => {
      const place = plan.placements[data.codes.indexOf(iso3)];
      expect(place.y).toBeCloseTo(plan.top + plan.starts[row] + plan.cell / 2);
      expect(place.x).toBeLessThan(plan.left);
    });
  });

  it('finds every cell from the middle of it', () => {
    for (const [row, column] of [[0, 0], [71, 72], [130, 4], [198, 198]]) {
      const x = plan.left + plan.starts[column] + plan.cell / 2;
      const y = plan.top + plan.starts[row] + plan.cell / 2;
      expect(cellAt(plan, x, y)).toEqual({ row, column });
    }
    expect(cellAt(plan, plan.left - 5, plan.top + 5)).toBeUndefined();
    expect(cellAt(plan, plan.left + 5, plan.top + plan.side + 5)).toBeUndefined();
  });

  it('fills the space: a cell is never smaller than it has to be', () => {
    expect(plan.side).toBeGreaterThan(Math.min(box.width * 0.72, box.height * 0.85));
  });
});

describe('moveCell', () => {
  it('moves one cell with an arrow key and stops at the edges', () => {
    expect(moveCell({ row: 5, column: 5 }, 'ArrowRight', 199)).toEqual({ row: 5, column: 6 });
    expect(moveCell({ row: 5, column: 5 }, 'ArrowUp', 199)).toEqual({ row: 4, column: 5 });
    expect(moveCell({ row: 0, column: 198 }, 'ArrowRight', 199)).toEqual({ row: 0, column: 198 });
    expect(moveCell({ row: 0, column: 198 }, 'ArrowUp', 199)).toEqual({ row: 0, column: 198 });
  });
});
