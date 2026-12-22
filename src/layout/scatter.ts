// ABOUTME: Lays countries out by two counts at once: doors their passport opens, across, and passports they admit, up.
// ABOUTME: Both axes start at zero and share one range, so the diagonal is where the two counts are equal.
import type { Plot } from './bars.ts';
import { isNarrow, tileAt, type Box, type Placement } from './placement.ts';
import { spreadApart } from './spread.ts';

export interface Scatter {
  placements: Placement[];
  plot: Plot & { xOf: (value: number) => number; yOf: (value: number) => number };
}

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
  // Marks may overlap, so that a country is never more than a few doors away from its true position.
  spreadApart(placements, side * 0.6, 40);
  return { placements, plot: { ...plot, xOf, yOf } };
}
