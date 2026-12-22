// ABOUTME: Lays countries out as equal tiles that keep roughly their place on the map.
// ABOUTME: One country is one tile, so Nauru is as easy to see as Russia.
import type { Iso3 } from '../data/contract.ts';
import { tileAt, type Box, type Placement } from './placement.ts';

/** Column and row of each country's tile. */
export type TileGrid = Record<Iso3, [column: number, row: number]>;

const TILE_SHARE = 0.9;

export function layTiles(codes: Iso3[], grid: TileGrid, box: Box): Placement[] {
  const cells = Object.values(grid);
  const columns = Math.max(...cells.map(([column]) => column)) + 1;
  const rows = Math.max(...cells.map(([, row]) => row)) + 1;
  const cell = Math.min(box.width / columns, box.height / rows);
  const left = (box.width - columns * cell) / 2;
  const top = (box.height - rows * cell) / 2;

  return codes.map((code) => {
    if (!grid[code]) throw new Error(`${code} has no tile. Add one to src/layout/tile-grid.json.`);
    const [column, row] = grid[code];
    return tileAt(left + (column + 0.5) * cell, top + (row + 0.5) * cell, cell * TILE_SHARE);
  });
}
