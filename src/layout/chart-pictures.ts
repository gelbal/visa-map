// ABOUTME: Turns the scenes with axes into pictures: ranked bars, the scatter of both directions and lines over time.
// ABOUTME: Adds axes that start at zero, guides with words, and as many country names as fit.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import { namedIn } from '../scene/names.ts';
import type { Scene } from '../scene/scene.ts';
import { layBars } from './bars.ts';
import { drawNames, frame, rectOf, rectOfWords, segment, type Stroke, type Words } from './drawing.ts';
import { overlap, placeLabels, textWidth, type Name, type PlacedName, type Rect } from './labels.ts';
import { layLines } from './lines.ts';
import { isLow, isNarrow, type Box, type Placement, type Point } from './placement.ts';
import { layScatter, type Scatter } from './scatter.ts';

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
  /** Only where every country has a line: one per country, and the names that stand at the ends of some. */
  lines?: { points: Point[][]; paths: string[]; right: number; names: NamedEnd[] };
}

type NamedEnd = PlacedName & { iso3: Iso3 };

const GRID_STEP = 50;
const MOST_NAMES_NARROW = 6;

export function pictureBars(scene: Scene, data: Dataset, box: Box): Picture {
  const { layout, direction, snapshot } = scene;
  const byPeople = layout === 'by-people';
  const values = data.codes.map((iso3) => data.doors(direction, snapshot, iso3));
  const weights = data.countries.map(({ population }) => (byPeople ? population : 1));
  const { placements, plot, xAtShare } = layBars(values, weights, box);
  const { small, normal } = textSizes(box);

  const middle = halfwayIn(values, () => 1);
  const guides = [
    {
      x: placements[middle].x,
      height: byPeople ? 0.99 : 0.8,
      title: 'Half of all countries',
      value: values[middle],
    },
  ];
  if (byPeople) {
    const value = values[halfwayIn(values, (i) => weights[i])];
    guides.push({ x: xAtShare(0.5), height: 0.8, title: 'Half of all people', value });
  }

  const unit = direction === 'out' ? 'open doors' : 'passports let in';
  const axis = pictureAxis(plot.yOf, plot, plot.most, unit, small);
  const ranked = direction === 'out' ? 'Each bar is one passport, fewest doors first' : 'Each bar is one country, fewest passports first';
  const caption = byPeople ? 'Each bar is as wide as its country’s population' : ranked;
  const words: Words[] = [...axis.words, { kind: 'tick', text: caption, x: plot.left, y: plot.bottom + small * 1.6, size: small }];

  const under: Stroke[] = [];
  const guideLines: Rect[] = [];
  for (const { x, height, title, value } of guides) {
    const lines = [title, `${value} ${direction === 'out' ? 'doors' : 'passports'} or fewer`];
    const end = Math.max(x - 6, ...lines.map((text) => textWidth(text, normal)));
    const wordsAt = (top: number) => lines.map((text, i): Words => (
      { kind: 'note', text, x: end, y: top + normal * (0.8 + i * 1.2), size: normal, anchor: 'end' }
    ));
    const isFree = (top: number) => !wordsAt(top).some((own) => words.some((other) => overlap(rectOfWords(own), rectOfWords(other))));
    let top = plot.yOf(plot.most * height);
    while (!isFree(top) && top < plot.yOf(value)) top += normal / 4;
    under.push({ kind: 'guide', d: segment(x, plot.yOf(value), x, top) });
    words.push(...wordsAt(top));
    guideLines.push({ left: x - 3, right: x + 3, top, bottom: plot.yOf(value) });
  }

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
  const marks = placements.map(rectOf);
  const words = [...axis.words, ...ticks, ...captions, ...nameDiagonal(plot, most, marks, small)];

  const names = mostImportant(scene, data, box).map((iso3): Name => (
    { text: data.country(iso3).name, mark: rectOf(placements[data.codes.indexOf(iso3)]) }
  ));
  const taken = { marks, words: words.map(rectOfWords) };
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

/** The words beside the diagonal, where they cover no country. The text explains the line too, so a full picture goes without. */
function nameDiagonal({ xOf, yOf, left, right }: Scatter['plot'], most: number, marks: Rect[], size: number): Words[] {
  const text = 'As many in as out';
  const places = [0.93, 0.85, 0.77, 0.69, 0.61, 0.53, 0.45].flatMap((share): Words[] => {
    const [x, y] = [xOf(most * share), yOf(most * share)];
    return [
      { kind: 'tick', text, x: x - 12, y, size, anchor: 'end' },
      { kind: 'tick', text, x: x + 12, y: y + size * 0.7, size },
    ];
  });
  const free = places.find((place) => {
    const rect = rectOfWords(place);
    return rect.left > left && rect.right <= right && !marks.some((mark) => overlap(rect, mark));
  });
  return free ? [free] : [];
}

export function pictureYears(scene: Scene, data: Dataset, box: Box): Picture {
  const series = data.codes.map((iso3) => data.noVisaSeries(iso3));
  const { placements, plot, points, paths } = layLines(series, box);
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
  const middle = (from + to) / 2;
  const reach = Math.min(middle, plot.right - middle);
  const bandWords: Words = {
    kind: 'tick',
    text: textWidth('Borders closed by the pandemic', small) / 2 <= reach ? 'Borders closed by the pandemic' : 'Pandemic',
    x: middle, y: plot.top - small * 0.5, size: small, anchor: 'middle',
  };

  const names = placeAtEnds(named, { placements, right: plot.right, avoid: placements }, data, box);
  const drawn = drawNames(names, normal);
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
    lines: { points, paths, right: plot.right, names },
  };
}

/** Names with their latest count, to the right of the lines and clear of the marks they should avoid. */
function placeAtEnds(codes: Iso3[], { placements, right, avoid }: Ends, data: Dataset, box: Box): NamedEnd[] {
  const labels = new Map(codes.map((iso3) => [`${data.country(iso3).name} ${data.noVisaSeries(iso3).at(-1)!.value}`, iso3]));
  const names = [...labels].map(([text, iso3]): Name => ({ text, mark: rectOf(placements[data.codes.indexOf(iso3)]) }));
  const lines = { left: 0, right, top: 0, bottom: box.height };
  const limits = { widest: Math.min(170, box.width - right - 6), isColumn: true };
  return placeLabels(names, { marks: [...avoid.map(rectOf), lines] }, box, textSizes(box).normal, limits)
    .map((name) => ({ ...name, iso3: labels.get(name.text)! }));
}

interface Ends {
  placements: Placement[];
  right: number;
  avoid: Placement[];
}

/** The picture of the years with one line in front and named at its end. Names that stand in the way of that one step back. */
export function highlightLine(
  iso3: Iso3, { reader }: Scene, data: Dataset, picture: Picture, box: Box,
): Pick<Picture, 'over' | 'words'> & { names: NamedEnd[] } {
  const { small, normal } = textSizes(box);
  const { placements } = picture;
  const { paths, right, names } = picture.lines!;
  const index = data.codes.indexOf(iso3);
  const beside = ({ rect, mark }: PlacedName) => Math.abs(rect.top + rect.bottom - mark.top - mark.bottom) / 2 < 1.5 * normal;
  // Where there is no room nearby, the name covers some of the marks for as long as it is there, and on a very small screen the lines too.
  const own = [placements[index]];
  const [usual, overMarks, overLines] = [{ right, avoid: placements }, { right, avoid: own }, { right: 0, avoid: own }]
    .map((ends) => placeAtEnds([iso3], { placements, ...ends }, data, box)[0]);
  const placed = usual && beside(usual) ? usual : overMarks ?? overLines;
  const [{ date, value }] = data.noVisaSeries(iso3);
  const then = `${value} in ${date.slice(0, 4)}`;
  const x = Math.min(placed.rect.left, box.width - textWidth(then, small));
  const detail: Words = { kind: 'active-detail', text: then, x, y: placed.rect.bottom + small * 0.9, size: small };
  const room = { ...placed.rect, left: x, bottom: rectOfWords(detail).bottom };
  const others = names.filter((name) => name.iso3 !== iso3 && !overlap(name.rect, room));
  const [drawnOthers, drawnOwn] = [others, [placed]].map((some) => drawNames(some, normal));
  const d = paths[index];
  return {
    over: [
      ...drawnOthers.over,
      { kind: 'active-plate', d: frame(room) },
      { kind: 'active-casing', d },
      { kind: iso3 === reader ? 'active-reader-line' : 'active-line', d },
      ...drawnOwn.over,
    ],
    words: [
      ...picture.words.filter(({ kind }) => kind !== 'name'),
      ...drawnOthers.words,
      ...drawnOwn.words.map((words): Words => ({ ...words, kind: 'active-name' })),
      detail,
    ],
    names: [placed, ...others],
  };
}

export function textSizes(box: Box) {
  if (isLow(box)) return { small: 12, normal: 12 };
  return isNarrow(box) ? { small: 12, normal: 13 } : { small: 15, normal: 17 };
}

/** A phone has room for a few names, so only the first ones on the list get a chance. The words mention all names on the map of the groups. */
export function mostImportant(scene: Scene, data: Dataset, box: Box): Iso3[] {
  const isGroupMap = scene.layout === 'map' && scene.colour === 'community';
  return namedIn(scene, data).slice(0, isNarrow(box) && !isGroupMap ? MOST_NAMES_NARROW : undefined);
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
function halfwayIn(values: number[], weightOf: (i: number) => number): number {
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
