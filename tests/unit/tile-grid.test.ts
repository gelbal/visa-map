// ABOUTME: Checks the generated tile grid that gives every country one equal tile.
// ABOUTME: Neighbours must keep their directions, or readers cannot find a country where they expect it.
import { describe, expect, it } from 'vitest';
import grid from '../../src/layout/tile-grid.json';
import type { TileGrid } from '../../src/layout/tiles.ts';
import { countries } from './real-data.ts';

const cells = grid as unknown as TileGrid;
const codes = countries.map((country) => country.iso3);

describe('tile grid', () => {
  it('gives every country in the data its own cell', () => {
    expect(Object.keys(cells).sort()).toEqual([...codes].sort());
    expect(new Set(Object.values(cells).map(String)).size).toBe(codes.length);
  });

  it('is compact enough for readable tiles', () => {
    expect(Math.max(...Object.values(cells).map(([column]) => column))).toBeLessThan(26);
    expect(Math.max(...Object.values(cells).map(([, row]) => row))).toBeLessThan(18);
  });

  it.each([
    ['CAN', 'north', 'USA'], ['MEX', 'south', 'USA'], ['CHL', 'west', 'ARG'], ['PRT', 'west', 'ESP'],
    ['FRA', 'west', 'DEU'], ['ITA', 'south', 'DEU'], ['NOR', 'west', 'SWE'], ['TUR', 'west', 'IRN'],
    ['EGY', 'east', 'LBY'], ['ZAF', 'south', 'ZWE'], ['IND', 'west', 'CHN'], ['JPN', 'east', 'KOR'],
    ['NZL', 'east', 'AUS'], ['GBR', 'north', 'FRA'], ['ISL', 'west', 'NOR'], ['MDG', 'east', 'MOZ'],
  ])('keeps %s to the %s of %s', (a, direction, b) => {
    const [dx, dy] = [cells[a][0] - cells[b][0], cells[a][1] - cells[b][1]];
    const distance = { north: -dy, south: dy, west: -dx, east: dx }[direction]!;
    expect(distance).toBeGreaterThan(0);
  });
});
