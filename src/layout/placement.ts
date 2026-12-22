// ABOUTME: Where one country stands: a position, a size and how far it has turned into a tile.
// ABOUTME: Every layout returns placements, so moving between layouts is plain number interpolation.

/** Side of a country tile in its own coordinates, before scaling. */
export const TILE = 20;

export interface Box {
  width: number;
  height: number;
  /** How much larger the reader's browser shows text than usual. The names inside a picture keep their size. */
  textScale?: number;
}

/** Below this width, in pixels, layouts use smaller text and margins. */
export const NARROW = 600;
export const isNarrow = (box: Box) => box.width < NARROW;

/**
 * A picture this low is on a screen of at most 24rem, such as a phone held sideways: the bar and the margins take the rest.
 * The stylesheets make the legend small there too.
 */
const LOW = 304;
export const isLow = ({ height, textScale = 1 }: Box) => height < LOW * textScale;

/** Size of the code on a tile, as a share of the tile, and the smallest one that can be read. */
export const CODE_SHARE = 0.38;
const SMALLEST_CODE = 9;
export const fitsCode = ({ scaleX, scaleY }: Placement) => Math.min(scaleX, scaleY) * TILE * CODE_SHARE >= SMALLEST_CODE;

export interface Point {
  x: number;
  y: number;
}

export interface Placement extends Point {
  /** Width and height as multiples of a tile. They only differ for bars. */
  scaleX: number;
  scaleY: number;
  /** 0 is the shape on the map, 1 is the tile. */
  tileness: number;
  /** Drawn from a dot instead of its real outline. Always true in tile layouts, where it makes no difference. */
  asDot: boolean;
}

/** Where a country goes that a picture leaves out: it shrinks into the corner where reading starts. */
export const ABSENT: Placement = { x: 0, y: 0, scaleX: 0, scaleY: 0, tileness: 1, asDot: true };
export const isPresent = ({ scaleX }: Placement) => scaleX > 0;

/** Exact at both ends, so a finished move leaves no rounding behind. */
export const between = (from: number, to: number, t: number) => from * (1 - t) + to * t;

export function blendPlacements(from: Placement[], to: Placement[], t: number): Placement[] {
  return to.map((end, i) => {
    const start = from[i];
    return {
      x: between(start.x, end.x, t),
      y: between(start.y, end.y, t),
      scaleX: between(start.scaleX, end.scaleX, t),
      scaleY: between(start.scaleY, end.scaleY, t),
      tileness: between(start.tileness, end.tileness, t),
      // On the way between a dot and a real outline, the outline shrinks or grows and no dot jumps in.
      asDot: t < 1 ? start.asDot && end.asDot : end.asDot,
    };
  });
}

export function toTransform({ x, y, scaleX, scaleY }: Pick<Placement, 'x' | 'y' | 'scaleX' | 'scaleY'>): string {
  const scale = scaleX === scaleY ? `${+scaleX.toFixed(4)}` : `${+scaleX.toFixed(4)} ${+scaleY.toFixed(4)}`;
  return `translate(${+x.toFixed(2)} ${+y.toFixed(2)}) scale(${scale})`;
}

/** A square tile with a given side, centred on a point. */
export function tileAt(x: number, y: number, side: number): Placement {
  return { x, y, scaleX: side / TILE, scaleY: side / TILE, tileness: 1, asDot: true };
}
