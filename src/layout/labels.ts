// ABOUTME: Writes names next to marks without covering any data: it looks for the closest free space.
// ABOUTME: A name that lands further away gets a thin line to its mark, and one that finds no room is left out.
import type { Box } from './placement.ts';

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Name {
  text: string;
  mark: Rect;
  /** Try first to stand on the mark, as the name of a large country on a map does. */
  isCentred?: boolean;
}

export interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface PlacedName extends Name {
  rect: Rect;
  lines: string[];
  leader?: Line;
}

const GAP = 4;
const STEP = 7;
const REACH = 120;
const COLUMN_STEP = 3;
const COLUMN_REACH = 240;
/** Beyond this distance the eye needs a line to find the mark. */
const LEADER_FROM = 9;
export const LINE_HEIGHT = 1.2;

/** Where a name may stand around its mark, best first: which way to go, and how to line up along the mark. */
const directions: [x: number, y: number][] = [
  [1, 0], [-1, 0], [0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1],
  [0.5, -1], [-0.5, -1], [0.5, 1], [-0.5, 1], [1, -0.5], [-1, -0.5], [1, 0.5], [-1, 0.5],
];

interface Taken {
  /** Marks that no name may cover. The line to a name may pass over them. */
  marks: Rect[];
  /** Other text. Neither a name nor its line may touch it. */
  words?: Rect[];
}

interface Limits {
  /** A longer name breaks into several lines. */
  widest?: number;
  /** How far from its mark a name may stand. */
  reach?: number;
  /** Names of a few marks in a column: a higher mark has the higher name. */
  isColumn?: boolean;
  /** A name that would stick out at the side slides back into the picture. */
  slides?: boolean;
}

const centre: typeof directions = [[0, 0], ...directions];

/** Earlier names matter more, so they choose first. */
export function placeLabels(names: Name[], taken: Taken, box: Box, size: number, limits: Limits = {}): PlacedName[] {
  if (!limits.isColumn) return placeInTurn(names, taken, box, size, limits);
  // In a column every name limits where the next can stand, so each order gets a try until one has room for all.
  const worth = (placed: PlacedName[]) => names.reduce((sum, { text }) => sum * 2 + Number(placed.some((name) => name.text === text)), 0);
  let best: PlacedName[] = [];
  for (const order of ordersOf(names)) {
    const placed = placeInTurn(order, taken, box, size, limits);
    if (worth(placed) > worth(best)) best = placed;
    if (best.length === names.length) break;
  }
  return best;
}

function ordersOf<T>(items: T[]): T[][] {
  if (items.length < 2) return [items];
  return items.flatMap((item, i) => ordersOf(items.toSpliced(i, 1)).map((rest) => [item, ...rest]));
}

function placeInTurn(
  names: Name[], { marks, words = [] }: Taken, box: Box, size: number, { widest = Infinity, reach = REACH, isColumn, slides }: Limits,
): PlacedName[] {
  const placed: PlacedName[] = [];
  for (const { text, mark, isCentred } of names) {
    const lines = wrapText(text, widest, size);
    const width = Math.max(...lines.map((line) => textWidth(line, size)));
    const height = lines.length * size * LINE_HEIGHT;
    const texts = [...words, ...placed.map(({ rect }) => rect)];
    const places = isColumn
      ? placesBeside(mark, width, height, box.width)
      : placesAround(mark, width, height, isCentred ? centre : directions, reach);
    for (const place of places) {
      const shift = slides ? Math.max(0, -place.left) - Math.max(0, place.right - box.width) : 0;
      const rect = { ...place, left: place.left + shift, right: place.right + shift };
      const leader = leaderBetween(mark, rect, isColumn);
      const isInside = rect.left >= 0 && rect.right <= box.width && rect.top >= 0 && rect.bottom <= box.height;
      const isFree = ![...marks, ...texts].some((other) => overlap(rect, other));
      const isClear = !placed.some((other) => other.leader && crosses(other.leader, rect))
        && !(leader && texts.some((other) => crosses(leader, other)));
      const isInOrder = !isColumn || placed.every((other) => (
        other.mark.top < mark.top ? other.rect.bottom <= rect.top : other.mark.top === mark.top || rect.bottom <= other.rect.top
      ));
      if (isInside && isFree && isClear && isInOrder) {
        placed.push({ text, mark, rect, lines, leader });
        break;
      }
    }
  }
  return placed;
}

function* placesAround(mark: Rect, width: number, height: number, towards: typeof directions, reach: number): Generator<Rect> {
  const [middleX, middleY] = [(mark.left + mark.right) / 2, (mark.top + mark.bottom) / 2];
  const [reachX, reachY] = [(mark.right - mark.left + width) / 2, (mark.bottom - mark.top + height) / 2];
  for (let distance = GAP; distance <= reach; distance += STEP) {
    for (const [towardsX, towardsY] of towards) {
      const x = middleX + towardsX * (reachX + distance);
      const y = middleY + towardsY * (reachY + distance);
      yield { left: x - width / 2, right: x + width / 2, top: y - height / 2, bottom: y + height / 2 };
    }
  }
}

/** Beside a mark in a column, as little as possible above or below it, and to its right if there is room. */
function* placesBeside(mark: Rect, width: number, height: number, edge: number): Generator<Rect> {
  const middle = (mark.top + mark.bottom) / 2;
  const start = mark.right + GAP;
  const lefts = Array.from({ length: Math.ceil(edge / STEP) }, (_, i) => i * STEP);
  const nearestFirst = [...lefts.map((away) => start + away), ...lefts.map((away) => start - away)]
    .filter((left) => left >= 0 && left + width <= edge);
  for (let distance = 0; distance <= COLUMN_REACH; distance += COLUMN_STEP) {
    for (const y of [middle - distance, middle + distance]) {
      for (const left of nearestFirst) yield { left, right: left + width, top: y - height / 2, bottom: y + height / 2 };
    }
  }
}

/** From the middle of the mark to the closest point of the name. */
function leaderBetween(mark: Rect, rect: Rect, isColumn = false): PlacedName['leader'] {
  const [x1, y1] = [(mark.left + mark.right) / 2, (mark.top + mark.bottom) / 2];
  const x2 = Math.min(Math.max(x1, rect.left), rect.right);
  const y2 = Math.min(Math.max(y1, rect.top), rect.bottom);
  const gapX = Math.max(mark.left - rect.right, rect.left - mark.right, 0);
  const gapY = Math.max(mark.top - rect.bottom, rect.top - mark.bottom, 0);
  // In a column the marks are so close that a name just above or below its own seems to belong to another.
  const needsLine = isColumn ? gapY > 0 : Math.hypot(gapX, gapY) > LEADER_FROM;
  return needsLine ? { x1, y1, x2, y2 } : undefined;
}

export function overlap(a: Rect, b: Rect): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** Whether a line touches a rectangle: it cuts the line down to the part between each pair of sides. */
export function crosses({ x1, y1, x2, y2 }: Line, { left, top, right, bottom }: Rect): boolean {
  let [from, to] = [0, 1];
  for (const [start, change, low, high] of [[x1, x2 - x1, left, right], [y1, y2 - y1, top, bottom]]) {
    if (change === 0) {
      if (start < low || start > high) return false;
      continue;
    }
    const [a, b] = [(low - start) / change, (high - start) / change];
    from = Math.max(from, Math.min(a, b));
    to = Math.min(to, Math.max(a, b));
  }
  return from <= to;
}

const NARROW_LETTERS = /[ijltfrI.,:;'’()|· \u00a0]/;
const WIDE_LETTERS = /[mwMWÅÇGOQ%–]/;

/** A slightly generous estimate for bold Overpass, so that measuring never needs the browser. */
export function textWidth(text: string, size: number): number {
  const ems = [...text].reduce((sum, letter) => {
    if (NARROW_LETTERS.test(letter)) return sum + 0.34;
    if (WIDE_LETTERS.test(letter)) return sum + 0.84;
    return sum + (letter === letter.toLowerCase() ? 0.58 : 0.67);
  }, 0);
  return ems * size;
}

export function wrapText(text: string, width: number, size: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const longer = lines.length > 0 ? `${lines.at(-1)} ${word}` : word;
    if (lines.length > 0 && textWidth(longer, size) <= width) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}
