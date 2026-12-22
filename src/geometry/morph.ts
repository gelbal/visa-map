// ABOUTME: Turns a country's outline into a square tile through any value between 0 and 1.
// ABOUTME: Every vertex slides to a fixed point on the tile, so the change can stop or reverse at any time.
import { TILE } from '../layout/placement.ts';
import { ringArea, type Point, type Ring } from './rings.ts';

/** Returns the SVG path for a given tileness: 0 is the map shape, 1 is the tile. Draw it at PATH_SCALE. */
export type Morph = (tileness: number) => string;

/** Paths count in tenths, because writing whole numbers is about three times faster than writing fractions. */
export const PATH_SCALE = 0.1;

const HALF = TILE / 2;
const TILE_CORNERS: Point[] = [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]];
const TILE_PATH = pathOf([TILE_CORNERS]);

interface Outline {
  start: Ring;
  end: Ring;
}

export function createMorph(rings: Ring[], centre: Point): Morph {
  const [mainland, ...islands] = rings.map((ring) => ring.map(([x, y]): Point => [x - centre[0], y - centre[1]]));
  const outlines = [toTile(mainland), ...islands.map(toCentre)];
  const mapPath = pathOf([mainland, ...islands]);

  return (tileness) => {
    if (tileness <= 0) return mapPath;
    if (tileness >= 1) return TILE_PATH;
    return pathOf(outlines.map(({ start, end }) => blend(start, end, tileness)));
  };
}

/** Pairs the four extreme corners of an outline with the tile's corners and spreads the rest along the sides. */
function toTile(ring: Ring): Outline {
  const clockwise = ringArea(ring) < 0 ? ring.toReversed() : ring;
  const corners = TILE_CORNERS.map(([x, y]) => indexOfFurthest(clockwise, x, y));
  const start: Ring = [];
  const end: Ring = [];

  corners.forEach((from, side) => {
    const to = corners[(side + 1) % 4];
    const count = Math.max(1, (to - from + clockwise.length) % clockwise.length);
    const [cornerX, cornerY] = TILE_CORNERS[side];
    const [nextX, nextY] = TILE_CORNERS[(side + 1) % 4];
    for (let i = 0; i < count; i++) {
      const share = i / count;
      start.push(clockwise[(from + i) % clockwise.length]);
      end.push([cornerX + (nextX - cornerX) * share, cornerY + (nextY - cornerY) * share]);
    }
  });
  return { start, end };
}

function toCentre(ring: Ring): Outline {
  return { start: ring, end: ring.map(() => [0, 0]) };
}

function indexOfFurthest(ring: Ring, directionX: number, directionY: number): number {
  const reach = ring.map(([x, y]) => x * directionX + y * directionY);
  return reach.indexOf(Math.max(...reach));
}

function blend(start: Ring, end: Ring, t: number): Ring {
  return start.map(([x, y], i) => [x + (end[i][0] - x) * t, y + (end[i][1] - y) * t]);
}

function pathOf(rings: Ring[]): string {
  return rings.map((ring) => `M${ring.map(([x, y]) => `${toPathUnits(x)} ${toPathUnits(y)}`).join('L')}Z`).join('');
}

function toPathUnits(value: number): number {
  return Math.round(value / PATH_SCALE);
}
