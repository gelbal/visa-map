// ABOUTME: Small helpers for closed outlines made of [x, y] points in screen coordinates.
// ABOUTME: Turns any GeoJSON geometry into such outlines, with the largest one first.
import type { GeoPath } from 'd3-geo';

export type Point = [number, number];
export type Ring = Point[];

/** Positive when the ring runs clockwise on screen, where y points down. */
export function ringArea(ring: Ring): number {
  return ring.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = ring[(i + 1) % ring.length];
    return sum + (x * nextY - nextX * y) / 2;
  }, 0);
}

export function ringCentre(ring: Ring): Point {
  const area = ringArea(ring);
  const [x, y] = ring.reduce(
    ([sumX, sumY], [x, y], i) => {
      const [nextX, nextY] = ring[(i + 1) % ring.length];
      const cross = x * nextY - nextX * y;
      return [sumX + (x + nextX) * cross, sumY + (y + nextY) * cross];
    },
    [0, 0],
  );
  return [x / (6 * area), y / (6 * area)];
}

/** Draws a geometry with a d3 path and collects the points instead of drawing them. */
export function collectRings(path: GeoPath, geometry: GeoJSON.Geometry): Ring[] {
  const rings: Ring[] = [];
  const collector = {
    beginPath: () => {},
    moveTo: (x: number, y: number) => rings.push([[x, y]]),
    lineTo: (x: number, y: number) => rings[rings.length - 1].push([x, y]),
    closePath: () => {},
    arc: () => {},
  };
  path.context(collector as unknown as CanvasRenderingContext2D)(geometry);
  path.context(null);
  return rings.sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)));
}
