// ABOUTME: Finds the country a reader points at, by position or by arrow key.
// ABOUTME: Works on placements, so it behaves the same in every layout.
import { isPresent, TILE, type Placement, type Point } from './placement.ts';

export type ArrowKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

const directions: Record<ArrowKey, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

export function isArrowKey(key: string): key is ArrowKey {
  return Object.hasOwn(directions, key);
}

/** Index of the placement closest to a point, or -1 when none is within reach. */
export function nearest(placements: Placement[], x: number, y: number, reach: number): number {
  const distances = placements.map((place) => (isPresent(place) ? Math.hypot(place.x - x, place.y - y) : Infinity));
  const closest = Math.min(...distances);
  return closest <= reach ? distances.indexOf(closest) : -1;
}

/** Index of the closest placement towards an arrow key, or the current one when there is none. */
export function nextInDirection(placements: Placement[], current: number, key: ArrowKey): number {
  const [towardsX, towardsY] = directions[key];
  const from = placements[current];
  const effort = placements.map((place, i) => {
    const [dx, dy] = [place.x - from.x, place.y - from.y];
    const ahead = dx * towardsX + dy * towardsY;
    const aside = Math.abs(dx * towardsY + dy * towardsX);
    // A country counts as "in that direction" when it lies more ahead than aside.
    return i === current || !isPresent(place) || ahead <= 0 || aside > ahead ? Infinity : ahead + 2 * aside;
  });
  const least = Math.min(...effort);
  return least === Infinity ? current : effort.indexOf(least);
}

/** Lines closer together than this look like one. */
const SAME_LINE = 0.5;

/** Index of the line that passes closest to a point, or -1 if none is within reach. Among lines that look like one, those in front win. */
export function nearestLine(lines: Point[][], x: number, y: number, reach: number, inFront: number[] = []): number {
  const distances = lines.map((points) => Math.min(...points.slice(1).map((end, i) => distanceToSegment({ x, y }, points[i], end))));
  const closest = Math.min(...distances);
  if (closest > reach) return -1;
  return inFront.find((i) => distances[i] - closest < SAME_LINE) ?? distances.indexOf(closest);
}

function distanceToSegment({ x, y }: Point, from: Point, to: Point): number {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const along = Math.min(1, Math.max(0, ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - from.x - along * dx, y - from.y - along * dy);
}

/** Index of the country where reading starts: the top row, from the left. */
export function firstPlaced(placements: Placement[]): number {
  const present = placements.filter(isPresent).sort((a, b) => a.y - b.y || a.x - b.x);
  return placements.indexOf(present[0]);
}

export const isLetter = ({ key, ctrlKey, metaKey, altKey }: KeyboardEvent) => /^\p{L}$/u.test(key) && !ctrlKey && !metaKey && !altKey;

/** Index of the next name with a first letter, in the order of the alphabet and around, or the current one without any. */
export function nextNamed(names: string[], current: number, letter: string): number {
  const withLetter = names
    .map((name, i) => ({ name, i }))
    .filter(({ name }) => name.slice(0, 1).localeCompare(letter, 'en', { sensitivity: 'base' }) === 0)
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const next = withLetter.find(({ name }) => name.localeCompare(names[current], 'en') > 0) ?? withLetter[0];
  return next?.i ?? current;
}

/** Index of the bar that stands at a position across. */
export function barAt(placements: Placement[], x: number): number {
  const distances = placements.map((place) => Math.max(0, Math.abs(place.x - x) - (place.scaleX * TILE) / 2));
  return distances.indexOf(Math.min(...distances));
}

/** Index of the next bar to the left or right. Up and down stay on the same bar. */
export function nextBar(placements: Placement[], current: number, key: ArrowKey): number {
  const order = placements.map((_, i) => i).sort((a, b) => placements[a].x - placements[b].x);
  const position = order.indexOf(current) + directions[key][0];
  return order[Math.min(Math.max(position, 0), order.length - 1)];
}
