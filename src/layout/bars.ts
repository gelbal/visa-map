// ABOUTME: Lays countries out as bars, from the fewest doors on the left to the most on the right.
// ABOUTME: Heights always start at zero. Widths are equal, or follow a weight such as population.
import { TILE, type Box, type Placement } from './placement.ts';

export interface Plot {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface BarChart {
  placements: Placement[];
  /** `most` is the value at the top of the plot. */
  plot: Plot & { most: number; yOf: (value: number) => number };
  /** Where a share of the total weight has been passed, counting from the left. */
  xAtShare: (share: number) => number;
}

const MARGIN = { left: 34, right: 2, bottom: 46 };
/** Room above the tallest bar for the names. */
const LABEL_ROOM = 0.16;
const GAP = 0.75;
/** Bars thinner than this touch each other, because a gap would take most of their colour. */
const THINNEST_WITH_GAP = 3;

export function layBars(values: number[], weights: number[], box: Box): BarChart {
  const most = Math.max(...values);
  const plot = {
    left: MARGIN.left,
    right: box.width - MARGIN.right,
    top: box.height * LABEL_ROOM,
    bottom: box.height - MARGIN.bottom,
  };
  const yOf = (value: number) => plot.bottom - (value / most) * (plot.bottom - plot.top);
  const xAtShare = (share: number) => plot.left + share * (plot.right - plot.left);

  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const placements: Placement[] = [];
  let passed = 0;
  const fewestFirst = values.map((_, i) => i).sort((a, b) => values[a] - values[b] || weights[a] - weights[b]);
  for (const i of fewestFirst) {
    const left = xAtShare(passed / total);
    passed += weights[i];
    const width = xAtShare(passed / total) - left;
    const height = plot.bottom - yOf(values[i]);
    placements[i] = {
      x: left + width / 2,
      y: plot.bottom - height / 2,
      scaleX: (width > THINNEST_WITH_GAP ? width - GAP : width) / TILE,
      scaleY: height / TILE,
      tileness: 1,
      asDot: true,
    };
  }
  return { placements, plot: { ...plot, most, yOf }, xAtShare };
}
