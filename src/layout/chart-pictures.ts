// ABOUTME: Turns the scenes with axes into pictures: ranked bars, the scatter of both directions and lines over time.
// ABOUTME: Adds axes that start at zero, guides with words, and as many country names as fit.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import { namedIn } from '../scene/names.ts';
import type { Scene } from '../scene/scene.ts';
import { layBars } from './bars.ts';
import { drawNames, frame, rectOf, rectOfWords, segment, type Stroke, type Words } from './drawing.ts';
import { placeLabels, type Name, type Rect } from './labels.ts';
import { layLines } from './lines.ts';
import { isLow, isNarrow, type Box, type Placement } from './placement.ts';
import { layScatter } from './scatter.ts';

export interface Picture {
  /** One per country, in the order of countries.json. */
  placements: Placement[];
  /** Drawn beneath the countries. */
  under: Stroke[];
  /** Drawn above the countries. */
  over: Stroke[];
  words: Words[];
  /** Lowest edge of the picture, where a legend can follow. */
  bottom: number;
}

const GRID_STEP = 50;
const MOST_NAMES_NARROW = 6;

export function pictureBars(scene: Scene, data: Dataset, box: Box): Picture {
  const { layout, direction, snapshot } = scene;
  const byPeople = layout === 'by-people';
  const values = data.codes.map((iso3) => data.doors(direction, snapshot, iso3));
  const weights = data.countries.map(({ population }) => (byPeople ? population : 1));
  const { placements, plot, xAtShare } = layBars(values, weights, box);
  const { small, normal } = textSizes(box);

  const middle = middleOf(values, () => 1);
  const guides = [
    {
      x: placements[middle].x,
      height: byPeople ? 0.99 : 0.8,
      title: direction === 'out' ? 'The middle passport' : 'The middle country',
      value: values[middle],
    },
  ];
  if (byPeople) {
    const value = values[middleOf(values, (i) => weights[i])];
    guides.push({ x: xAtShare(0.5), height: 0.8, title: 'The middle person', value });
  }

  const under: Stroke[] = [];
  const words: Words[] = [];
  const guideLines: Rect[] = [];
  for (const { x, height, title, value } of guides) {
    const top = plot.yOf(plot.most * height);
    const lines = [title, direction === 'out' ? `${value} doors` : `${value} passports let in`];
    under.push({ kind: 'guide', d: segment(x, plot.yOf(value), x, top) });
    lines.forEach((text, i) => {
      words.push({ kind: 'note', text, x: x - 6, y: top + normal * (0.8 + i * 1.2), size: normal, anchor: 'end' });
    });
    guideLines.push({ left: x - 3, right: x + 3, top, bottom: plot.yOf(value) });
  }

  const unit = direction === 'out' ? 'open doors' : 'passports let in';
  const axis = pictureAxis(plot.yOf, plot, plot.most, unit, small);
  const caption = byPeople ? 'Each bar is as wide as its country’s population' : 'Each bar is one passport, fewest doors first';
  words.push(...axis.words, { kind: 'tick', text: caption, x: plot.left, y: plot.bottom + small * 1.6, size: small });

  const names = mostImportant(scene, data, box).map((iso3): Name => {
    const { left, right, top } = rectOf(placements[data.codes.indexOf(iso3)]);
    return { text: `${data.country(iso3).name} ${data.doors(direction, snapshot, iso3)}`, mark: { left, right, top, bottom: top + 2 } };
  });
  const taken = { marks: [...placements.map(rectOf), ...guideLines], words: words.map(rectOfWords) };
  const drawn = drawNames(placeLabels(names, taken, box, normal), normal);
  return {
    placements,
    under: [...axis.strokes, ...under],
    over: [...drawn.over, ...markReader(scene, data, placements)],
    words: [...words, ...drawn.words],
    bottom: box.height,
  };
}

export function pictureBalance(scene: Scene, data: Dataset, box: Box): Picture {
  const { snapshot } = scene;
  const across = data.codes.map((iso3) => data.openDoors(snapshot, iso3));
  const up = data.codes.map((iso3) => data.welcome(snapshot, iso3));
  const most = data.codes.length - 1;
  const { placements, plot } = layScatter(across, up, most, box);
  const { small, normal } = textSizes(box);

  const axis = pictureAxis(plot.yOf, plot, most, '', small);
  const ticks = steps(most).map((value): Words => ({
    kind: 'tick', text: `${value}`, x: plot.xOf(value), y: plot.bottom + small * 1.3, size: small, anchor: 'middle',
  }));
  const captions: Words[] = [
    { kind: 'note', text: 'Passports the country lets in', x: 0, y: small, size: small },
    { kind: 'note', text: 'Doors its own passport opens', x: plot.right, y: plot.bottom + small * 2.7, size: small, anchor: 'end' },
  ];
  const equal: Words = {
    kind: 'tick', text: 'As many in as out', x: plot.xOf(most * 0.93) - 12, y: plot.yOf(most * 0.93), size: small, anchor: 'end',
  };
  const words = [...axis.words, ...ticks, ...captions, equal];

  const names = mostImportant(scene, data, box).map((iso3): Name => (
    { text: data.country(iso3).name, mark: rectOf(placements[data.codes.indexOf(iso3)]) }
  ));
  const taken = { marks: placements.map(rectOf), words: words.map(rectOfWords) };
  const drawn = drawNames(placeLabels(names, taken, box, normal), normal);
  return {
    placements,
    under: [
      ...axis.strokes,
      ...steps(most).map((value): Stroke => ({ kind: 'grid', d: segment(plot.xOf(value), plot.top, plot.xOf(value), plot.bottom) })),
      { kind: 'guide', d: segment(plot.xOf(0), plot.yOf(0), plot.xOf(most), plot.yOf(most)) },
    ],
    over: drawn.over,
    words: [...words, ...drawn.words],
    bottom: box.height,
  };
}

export function pictureYears(scene: Scene, data: Dataset, box: Box): Picture {
  const series = data.codes.map((iso3) => data.noVisaSeries(iso3));
  const { placements, plot, paths } = layLines(series, box);
  const { small, normal } = textSizes(box);
  const named = namedIn(scene, data);
  const at = (iso3: Iso3) => data.codes.indexOf(iso3);

  const axis = pictureAxis(plot.yOf, plot, plot.most, '', small);
  const caption: Words = { kind: 'note', text: 'Places that need no visa', x: 0, y: small, size: small };
  const [firstYear, lastYear] = [series[0][0].date, series[0].at(-1)!.date].map((date) => Number(date.slice(0, 4)));
  const years = Array.from({ length: Math.floor((lastYear - firstYear) / 2) + 1 }, (_, i) => firstYear + i * 2);
  const yearWords = years.map((year): Words => ({
    kind: 'tick', text: `${year}`, x: Math.max(plot.left, plot.xOf(`${year}-01-01`)), y: plot.bottom + small * 1.5, size: small, anchor: 'middle',
  }));

  const closed = data.meta.snapshots.filter(({ pandemic }) => pandemic);
  const [from, to] = [plot.xOf(closed[0].date), plot.xOf(closed.at(-1)!.date)];
  const band: Stroke = { kind: 'band', d: frame({ left: from, right: to, top: plot.top, bottom: plot.bottom }) };
  const bandWords: Words = {
    kind: 'tick', text: 'Borders closed by the pandemic', x: (from + to) / 2, y: plot.top - small * 0.5, size: small, anchor: 'middle',
  };

  const names = named.map((iso3): Name => {
    const last = series[at(iso3)].at(-1)!.value;
    return { text: `${data.country(iso3).name} ${last}`, mark: rectOf(placements[at(iso3)]) };
  });
  const lines = { left: 0, right: plot.right, top: 0, bottom: box.height };
  const limits = { widest: Math.min(170, box.width - plot.right - 6), isColumn: true };
  const drawn = drawNames(placeLabels(names, { marks: [...placements.map(rectOf), lines] }, box, normal, limits), normal);
  const draw = (kind: Stroke['kind'], codes: Iso3[]) => codes.map((iso3): Stroke => ({ kind, d: paths[at(iso3)] }));
  return {
    placements,
    under: [
      band,
      ...axis.strokes,
      ...draw('line', data.codes.filter((iso3) => !named.includes(iso3))),
      ...draw('named-line', named.slice(1)),
      ...draw('reader-line', [scene.reader]),
    ],
    over: drawn.over,
    words: [...axis.words, caption, ...yearWords, bandWords, ...drawn.words],
    bottom: box.height,
  };
}

export function textSizes(box: Box) {
  if (isLow(box)) return { small: 11, normal: 11 };
  return isNarrow(box) ? { small: 12, normal: 13 } : { small: 15, normal: 17 };
}

/** A phone has room for a few names, so only the first ones on the list get a chance. */
export function mostImportant(scene: Scene, data: Dataset, box: Box): Iso3[] {
  return namedIn(scene, data).slice(0, isNarrow(box) ? MOST_NAMES_NARROW : undefined);
}

/** Horizontal grid lines from zero. The unit stands beside the highest number only. */
function pictureAxis(yOf: (value: number) => number, plot: { left: number; right: number }, most: number, unit: string, size: number) {
  const values = steps(most);
  return {
    strokes: values.map((value): Stroke => ({
      kind: value === 0 ? 'axis' : 'grid', d: segment(plot.left, yOf(value), plot.right, yOf(value)),
    })),
    words: values.map((value): Words => {
      const isHighest = value === values.at(-1) && unit !== '';
      return {
        kind: 'tick',
        text: isHighest ? `${value} ${unit}` : `${value}`,
        x: isHighest ? 0 : plot.left - 6,
        y: isHighest ? yOf(value) - size * 0.4 : yOf(value) + size * 0.35,
        size,
        anchor: isHighest ? 'start' : 'end',
      };
    }),
  };
}

function steps(most: number): number[] {
  return Array.from({ length: Math.floor(most / GRID_STEP) + 1 }, (_, i) => i * GRID_STEP);
}

/** The country at which half of the total weight has been counted, from the lowest value up. */
function middleOf(values: number[], weightOf: (i: number) => number): number {
  const order = values.map((_, i) => i).sort((a, b) => values[a] - values[b]);
  const total = order.reduce((sum, i) => sum + weightOf(i), 0);
  let passed = 0;
  return order.find((i) => (passed += weightOf(i)) >= total / 2)!;
}

/** Most countries are a hair's breadth here, so the reader's own bar gets a line that can be seen. */
function markReader({ reader }: Scene, data: Dataset, placements: Placement[]): Stroke[] {
  const { left, right, top, bottom } = rectOf(placements[data.codes.indexOf(reader)]);
  return [{ kind: 'reader-line', d: segment((left + right) / 2, bottom, (left + right) / 2, top) }];
}
