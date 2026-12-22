// ABOUTME: Lays countries out at the end of a line that shows one count over the years.
// ABOUTME: Countries that end on the same count stand side by side, so every one can be seen and picked.
import type { Plot } from './bars.ts';
import { isNarrow, TILE, type Box, type Placement } from './placement.ts';

export interface SeriesPoint {
  /** ISO date. */
  date: string;
  value: number;
}

export interface LineChart {
  placements: Placement[];
  plot: Plot & { most: number; xOf: (date: string) => number; yOf: (value: number) => number };
  /** One SVG path per country. */
  paths: string[];
}

/** The top has room for two lines of words. */
const MARGIN = { left: 34, top: 44, bottom: 34 };
/** Space to the right of the lines for the marks and the names, as a share of the width. */
const END_SHARE = { narrow: 0.38, wide: 0.26 };

export function layLines(series: SeriesPoint[][], box: Box): LineChart {
  const narrow = isNarrow(box);
  const [width, height] = narrow ? [2.5, 2.5] : [6, 4.5];
  const values = series.flatMap((points) => points.map(({ value }) => value));
  const most = Math.max(...values);
  const [first, last] = [series[0][0].date, series[0].at(-1)!.date].map(Date.parse);
  const plot = {
    left: MARGIN.left,
    right: Math.round(box.width * (1 - (narrow ? END_SHARE.narrow : END_SHARE.wide))),
    top: MARGIN.top,
    bottom: box.height - MARGIN.bottom,
  };
  const xOf = (date: string) => plot.left + ((Date.parse(date) - first) / (last - first)) * (plot.right - plot.left);
  const yOf = (value: number) => plot.bottom - (value / most) * (plot.bottom - plot.top);

  const paths = series.map((points) => `M${points.map(({ date, value }) => `${xOf(date).toFixed(1)} ${yOf(value).toFixed(1)}`).join('L')}`);
  const placed: Placement[] = [];
  const placements = series.map((points) => {
    const y = yOf(points.at(-1)!.value);
    let x = plot.right + width / 2 + 1;
    while (placed.some((other) => Math.abs(other.x - x) < width && Math.abs(other.y - y) < height)) x += width;
    const place = { x, y, scaleX: width / TILE, scaleY: height / TILE, tileness: 1, asDot: true };
    placed.push(place);
    return place;
  });
  return { placements, plot: { ...plot, most, xOf, yOf }, paths };
}
