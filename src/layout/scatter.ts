// ABOUTME: Lays countries out by two counts at once: doors their passport opens, across, and passports they admit, up.
// ABOUTME: Both axes start at zero and share one range, so the diagonal is where the two counts are equal.
import type { Plot } from './bars.ts';
import { isNarrow, tileAt, type Box, type Placement } from './placement.ts';
import { spreadApart } from './spread.ts';

export interface Scatter {
  placements: Placement[];
  plot: Plot & { xOf: (value: number) => number; yOf: (value: number) => number };
}

/** A mark may stand this many doors away from its true position, to leave its neighbours in view. */
const FARTHEST = 5;
/** How much closer than that the marks have to stand, so that the largest crowd fits around its position. */
const CROWD = 0.35;
const MARGIN = { left: 36, right: 12, top: 34, bottom: 46 };

export function layScatter(across: number[], up: number[], most: number, box: Box): Scatter {
  const narrow = isNarrow(box);
  const side = narrow ? 4.5 : 10;
  const plot = {
    left: MARGIN.left,
    right: box.width - MARGIN.right,
    top: MARGIN.top,
    bottom: box.height - MARGIN.bottom,
  };
  const xOf = (value: number) => plot.left + (value / most) * (plot.right - plot.left);
  const yOf = (value: number) => plot.bottom - (value / most) * (plot.bottom - plot.top);

  const placements = across.map((value, i) => tileAt(xOf(value), yOf(up[i]), side));
  const reach = Math.min(xOf(FARTHEST) - xOf(0), yOf(0) - yOf(FARTHEST));
  spreadApart(placements, Math.min(side * 0.6, reach * CROWD), 40);
  return { placements, plot: { ...plot, xOf, yOf } };
}
