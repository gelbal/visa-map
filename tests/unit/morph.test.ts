// ABOUTME: Tests the outline that turns a country into a tile and back.
// ABOUTME: Checks both ends exactly and that the shapes in between do not twist or collapse.
import { describe, expect, it } from 'vitest';
import { createMorph, PATH_SCALE } from '../../src/geometry/morph.ts';
import { ringArea, type Point } from '../../src/geometry/rings.ts';
import { TILE } from '../../src/layout/placement.ts';

const triangle: Point[] = [[100, 100], [130, 140], [90, 150]];
const island: Point[] = [[160, 100], [162, 104], [158, 104]];

function circle(radius: number, corners = 24): Point[] {
  return Array.from({ length: corners }, (_, i) => {
    const angle = (i / corners) * 2 * Math.PI;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
}

function pointsOf(path: string): Point[][] {
  return path
    .split('Z')
    .filter(Boolean)
    .map((ring) => ring.slice(1).split('L').map((pair) => pair.split(' ').map((n) => Number(n) * PATH_SCALE) as Point));
}

const tileArea = TILE * TILE;

describe('createMorph', () => {
  it('starts as the country, measured from its centre', () => {
    const [outline] = pointsOf(createMorph([triangle], [100, 130])(0));
    expect(outline).toHaveLength(3);
    expect(outline).toContainEqual([0, -30]);
    expect(outline).toContainEqual([-10, 20]);
  });

  it('ends as a square tile around the centre', () => {
    const [tile, ...rest] = pointsOf(createMorph([triangle, island], [100, 130])(1));
    expect(rest).toHaveLength(0);
    expect(Math.abs(ringArea(tile))).toBeCloseTo(tileArea);
    expect(Math.max(...tile.flat())).toBe(TILE / 2);
    expect(Math.min(...tile.flat())).toBe(-TILE / 2);
  });

  it('approaches the full tile even for outlines with few corners', () => {
    const [almostTile] = pointsOf(createMorph([triangle], [100, 130])(0.9999));
    expect(Math.abs(ringArea(almostTile))).toBeGreaterThan(tileArea * 0.98);
  });

  it('does not twist, whichever way the outline was drawn', () => {
    for (const outline of [circle(10), circle(10).reverse()]) {
      const morph = createMorph([outline], [0, 0]);
      for (const t of [0.25, 0.5, 0.75]) {
        const [between] = pointsOf(morph(t));
        expect(Math.abs(ringArea(between))).toBeGreaterThan(290);
      }
    }
  });

  it('writes whole numbers, which browsers format and read fastest', () => {
    const morph = createMorph([circle(10), island], [0, 0]);
    for (const t of [0, 0.37, 1]) expect(morph(t)).toMatch(/^[-\dMLZ ]+$/);
  });

  it('gathers islands into the tile', () => {
    const morph = createMorph([triangle, island], [100, 130]);
    const reach = (t: number) => Math.max(...pointsOf(morph(t))[1].map(([x, y]) => Math.hypot(x, y)));
    expect(reach(0.5)).toBeLessThan(reach(0.1));
    expect(reach(0.99)).toBeLessThan(1);
  });
});
