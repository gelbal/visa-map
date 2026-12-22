// ABOUTME: The parts of a picture that are not countries: axes, guide lines, links and words.
// ABOUTME: Layouts return them as plain data, and the figure draws them once the countries have arrived.
import { LINE_HEIGHT, textWidth, type PlacedName, type Rect } from './labels.ts';
import { TILE, type Placement } from './placement.ts';

export type StrokeKind =
  | 'band' | 'grid' | 'axis' | 'guide' | 'leader' | 'pin'
  | 'line' | 'named-line' | 'reader-line'
  | 'active-plate' | 'active-casing' | 'active-line' | 'active-reader-line'
  | 'link' | 'frame';

export interface Stroke {
  kind: StrokeKind;
  /** An SVG path in the coordinates of the figure. */
  d: string;
}

export type WordsKind = 'group' | 'detail' | 'tick' | 'note' | 'name' | 'share' | 'active-name' | 'active-detail';

export interface Words {
  kind: WordsKind;
  text: string;
  /** Written after the text in a lighter weight. */
  count?: number;
  /** Drawn as a small square before the text. */
  swatch?: string;
  x: number;
  /** Baseline. */
  y: number;
  size: number;
  anchor?: 'start' | 'middle' | 'end';
}

export const segment = (x1: number, y1: number, x2: number, y2: number) =>
  `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;

export const frame = ({ left, top, right, bottom }: Rect) =>
  `M${left.toFixed(1)} ${top.toFixed(1)}H${right.toFixed(1)}V${bottom.toFixed(1)}H${left.toFixed(1)}Z`;

const PIN_RADIUS = 3;

/** A small dot on the place that a name belongs to. */
export const pin = ({ x, y }: { x: number; y: number }) =>
  `M${(x - PIN_RADIUS).toFixed(1)} ${y.toFixed(1)}${[2, -2].map((way) => `a${PIN_RADIUS} ${PIN_RADIUS} 0 1 0 ${way * PIN_RADIUS} 0`).join('')}Z`;

export function rectOf({ x, y, scaleX, scaleY }: Placement): Rect {
  const [halfWidth, halfHeight] = [(scaleX * TILE) / 2, (scaleY * TILE) / 2];
  return { left: x - halfWidth, right: x + halfWidth, top: y - halfHeight, bottom: y + halfHeight };
}

/** The room that a text takes, by the same estimate that places names. */
export function rectOfWords({ text, count, x, y, size, anchor = 'start' }: Words): Rect {
  const width = textWidth(count === undefined ? text : `${text} ${count}`, size);
  const left = x - { start: 0, middle: width / 2, end: width }[anchor];
  return { left, right: left + width, top: y - size * 0.95, bottom: y + size * 0.25 };
}

export function drawNames(names: PlacedName[], size: number): { over: Stroke[]; words: Words[] } {
  return {
    over: names.flatMap(({ leader }) =>
      leader ? [{ kind: 'leader' as const, d: segment(leader.x1, leader.y1, leader.x2, leader.y2) }] : [],
    ),
    words: names.flatMap(({ lines, rect }) =>
      lines.map((line, i): Words => ({
        kind: 'name',
        text: line,
        x: rect.left,
        y: rect.top + size * (0.95 + i * LINE_HEIGHT),
        size,
      })),
    ),
  };
}
