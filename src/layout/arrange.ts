// ABOUTME: Turns a scene into a picture: the place of every country, and the words and lines around them.
// ABOUTME: The only module that knows which layout belongs to which scene.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import { comparisonLabel, groupName, groupPlace, NO_GROUP, NO_GROUPS_KNOWN, relationLabel, relationSummary, twoWayDoors } from '../data/facts.ts';
import { capitalised } from '../data/country-names.ts';
import { spreadOf } from '../data/sentences.ts';
import type { Camera, WorldMap } from '../geometry/world.ts';
import { isLit, type Scene } from '../scene/scene.ts';
import { hasLegend, legendFor, type LegendContent } from '../colour/legend.ts';
import { communityColour } from '../colour/paint.ts';
import { palette } from '../colour/palette.ts';
import { mostImportant, pictureBalance, pictureBars, pictureYears, textSizes, type Picture } from './chart-pictures.ts';
import { drawNames, frame, pin, rectOf, segment, type Stroke, type Words } from './drawing.ts';
import { DETAIL_SIZE, packGroups, SMALLEST_LABEL, SWATCH_SHARE, type Group } from './groups.ts';
import { LINE_HEIGHT, placeLabels, textWidth, wrapText, type Rect } from './labels.ts';
import { layMap } from './map.ts';
import { layMatrix, type MatrixPlan } from './matrix.ts';
import { ABSENT, between, blendPlacements, isLow, isNarrow, type Box, type Placement, type Point } from './placement.ts';
import tileGrid from './tile-grid.json' with { type: 'json' };
import { layTiles, type TileGrid } from './tiles.ts';

export interface Arrangement extends Picture {
  camera: Camera;
  matrix?: MatrixPlan;
  /** The countries have arrived, so everything around them can show. */
  settled: boolean;
}

/** Height that nearly every legend fits in, kept free under the picture. */
export function legendRoom(box: Box): number {
  const room = isLow(box) ? 45 : isNarrow(box) ? 74 : 60;
  return room * legendScale(box);
}

/** A legend grows with the text size that readers set in their browser, up to this limit, so the picture keeps some room. */
const LARGEST_LEGEND = 1.5;
const legendScale = ({ textScale = 1 }: Box) => Math.min(textScale, LARGEST_LEGEND);

/** The sizes of the legend in Legend.svelte and WorldFigure.svelte, in pixels: the usual ones, and those under a low picture. */
const LEGEND = { padding: 11, line: 22.5, text: 15.3, swatch: 25, gap: 20 };
const LOW_LEGEND = { padding: 7, line: 18.1, text: 12.1, swatch: 21, gap: 20 };

/** How high the entries of a legend are once they are wrapped, by the same estimate of text that places names. */
export function legendHeight({ entries }: LegendContent, box: Box, scale = legendScale(box)): number {
  const sizes = isLow(box) ? LOW_LEGEND : LEGEND;
  const width = box.width / scale;
  const widths = entries.map(({ text }) => sizes.swatch + textWidth(text, sizes.text));
  if (widths.length === 0) return 0;
  let [lines, used] = [1, 0];
  for (const entry of widths) {
    if (used > 0 && used + entry > width) [lines, used] = [lines + 1, 0];
    // One entry can be longer than a line.
    lines += Math.max(1, Math.ceil((entry - sizes.swatch) / (width - sizes.swatch))) - 1;
    used += entry + sizes.gap;
  }
  return (sizes.padding + lines * sizes.line) * scale;
}

/** The most that a legend may take of the height of a picture. */
const MOST_LEGEND = 0.45;
const SCALE_STEP = 0.1;

export interface FittedLegend extends LegendContent {
  /** Size of its letters, compared to the usual size. */
  scale: number;
  height: number;
}

/** Where a legend would take too much from the picture, it gets short names, and then smaller letters, down to the usual size. */
export function fitLegend(content: LegendContent, box: Box): FittedLegend {
  const largest = legendScale(box);
  const short = content.entries.map(({ shortText, ...entry }) => ({ ...entry, text: shortText ?? entry.text }));
  const steps = Math.max(0, Math.ceil((largest - 1) / SCALE_STEP));
  const scales = Array.from({ length: steps + 1 }, (_, i) => (i < steps ? largest - i * SCALE_STEP : Math.min(largest, 1)));
  const attempts = [{ entries: content.entries, scale: largest }, ...scales.map((scale) => ({ entries: short, scale }))]
    .map(({ entries, scale }) => ({ ...content, entries, scale, height: legendHeight({ entries }, box, scale) }));
  return attempts.find(({ height }) => height <= box.height * MOST_LEGEND) ?? attempts.at(-1)!;
}

export function arrange(scene: Scene, data: Dataset, world: WorldMap, box: Box): Arrangement {
  const legend = fitLegend(legendFor(scene, data), box);
  // Whatever the legend needs, the countries keep some of the height.
  const room = hasLegend(legend) ? Math.min(Math.max(legendRoom(box), legend.height), box.height * 0.6) : 0;
  const inner = { width: box.width, height: box.height - room };
  return { camera: world.cameraOn(scene.focus, inner), settled: true, ...pictureOf(scene, data, world, inner) };
}

function pictureOf(scene: Scene, data: Dataset, world: WorldMap, box: Box): Picture & { matrix?: MatrixPlan } {
  switch (scene.layout) {
    case 'map':
      return pictureMap(scene, data, world, box);
    case 'tiles':
      return pictureTiles(scene, data, box);
    case 'by-doors':
    case 'by-people':
      return pictureBars(scene, data, box);
    case 'by-balance':
      return pictureBalance(scene, data, box);
    case 'by-year':
      return pictureYears(scene, data, box);
    case 'matrix':
      return pictureMatrix(scene, data, box);
    default:
      return pictureGroups(scene, data, box);
  }
}

export function blendArrangements(from: Arrangement, to: Arrangement): (t: number) => Arrangement {
  const isMoving = from.placements.some((start, i) => {
    const end = to.placements[i];
    return start.x !== end.x || start.y !== end.y || start.scaleX !== end.scaleX || start.scaleY !== end.scaleY;
  });
  return (t) => ({
    ...to,
    settled: !isMoving || t === 1,
    placements: blendPlacements(from.placements, to.placements, t),
    camera: {
      zoom: between(from.camera.zoom, to.camera.zoom, t),
      x: between(from.camera.x, to.camera.x, t),
      y: between(from.camera.y, to.camera.y, t),
    },
  });
}

function pictureMap(scene: Scene, data: Dataset, world: WorldMap, box: Box): Picture {
  const camera = world.cameraOn(scene.focus, box);
  const placements = layMap(world, camera);
  const { normal } = textSizes(box);
  const dotRadius = world.dotRadius * Math.sqrt(camera.zoom);
  // On the map a name may cover land, as on any map, but not the small states that are drawn as dots.
  const dot = ({ x, y }: Placement): Rect => ({ left: x - dotRadius, right: x + dotRadius, top: y - dotRadius, bottom: y + dotRadius });
  const names = mostImportant(scene, data, box).map((iso3) => {
    const at = data.codes.indexOf(iso3);
    const text = data.country(iso3).name;
    const isRoomy = !placements[at].asDot && Math.sqrt(world.shapes[at].area) * camera.zoom > textWidth(text, normal);
    return { text, mark: dot(placements[at]), isCentred: isRoomy };
  });
  const isInside = ({ mark }: { mark: Rect }) => mark.left > 0 && mark.right < box.width && mark.top > 0 && mark.bottom < box.height;
  const marks = placements.filter(({ asDot }) => asDot).map(dot);
  const bottom = Math.min(box.height, camera.y + world.height * camera.zoom);
  // Between large countries a name far from its own would read as the name of a neighbour.
  const reach = scene.focus === 'world' && !isNarrow(box) ? undefined : 26;
  const placed = placeLabels(names.filter(isInside), { marks }, { width: box.width, height: bottom }, normal, { reach });
  const { over, words } = drawNames(placed, normal);
  // The name of a small country may stand on its neighbour, so a pin marks the country that is meant.
  const middles = placed.map(({ mark, rect }) => ({ x: (mark.left + mark.right) / 2, y: (mark.top + mark.bottom) / 2, rect }));
  const covers = ({ left, right, top, bottom }: Rect, { x, y }: Point) => left <= x && x <= right && top <= y && y <= bottom;
  const pinned = middles.filter(({ rect, ...middle }) => ![rect, ...marks].some((other) => covers(other, middle)));
  const pins = pinned.map((middle): Stroke => ({ kind: 'pin', d: pin(middle) }));
  return { placements, under: [], over: [...over, ...pins], words, bottom };
}

function pictureTiles(scene: Scene, data: Dataset, box: Box): Picture {
  const placements = layTiles(data.codes, tileGrid as unknown as TileGrid, box);
  const { normal } = textSizes(box);
  const at = (iso3: Iso3) => placements[data.codes.indexOf(iso3)];
  const links = linksIn(scene, data);
  const named = links.length > 0 ? [scene.subject, ...links.map(({ to }) => to)] : mostImportant(scene, data, box);
  const names = named.map((iso3) => ({ text: data.country(iso3).name, mark: rectOf(at(iso3)) }));
  // A name may stand on tiles that have stepped back, which show no code of their own.
  const arrows = links.map(({ to, relation }) => arrow(at(scene.subject), at(to), relation));
  const marks = [...data.codes.filter((iso3) => isLit(iso3, scene)).map((iso3) => rectOf(at(iso3))), ...arrows.flatMap(({ marks: along }) => along)];
  const bottom = Math.max(...placements.map((place) => rectOf(place).bottom));
  // Between arrows there is less free space, so a name may stand further away.
  const reach = links.length > 0 ? 90 : 40;
  const drawn = drawNames(placeLabels(names, { marks }, { width: box.width, height: bottom }, normal, { reach }), normal);
  return {
    placements,
    under: [],
    over: [...arrows.map(({ d }): Stroke => ({ kind: 'link', d })), ...drawn.over],
    words: drawn.words,
    bottom,
  };
}

const MOST_LINKS = 3;

/** A few countries in the spotlight of a relation scene are examples: each one gets an arrow to the subject. */
function linksIn({ colour, spotlight, subject, snapshot }: Scene, data: Dataset) {
  if (colour !== 'relation' || spotlight.length > MOST_LINKS) return [];
  return spotlight.flatMap((to) => {
    const relation = data.relation(snapshot, subject, to);
    return relation === 'both' || relation === 'out' || relation === 'in' ? [{ to, relation }] : [];
  });
}

const ARROW_MARKS = 40;
const ARROW_CLEARANCE = 4;

/** A curve between two tiles with a head at every end that people may walk through, and the room it takes. */
function arrow(from: Placement, to: Placement, relation: 'both' | 'out' | 'in'): { d: string; marks: Rect[] } {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = Math.hypot(dx, dy);
  const half = rectOf(from).right - from.x;
  // Between neighbours there is no room for a flat curve, so theirs jumps from one tile to the other.
  const isNear = length < half * 6;
  const curve = isNear ? (half * 3) / length : 0.18;
  const bend = { x: from.x + dx / 2 + dy * curve, y: from.y + dy / 2 - dx * curve };
  const gap = isNear ? half : half + 5;
  const towards = (a: { x: number; y: number }, b: { x: number; y: number }, distance: number) => {
    const span = Math.hypot(b.x - a.x, b.y - a.y);
    return { x: a.x + ((b.x - a.x) / span) * distance, y: a.y + ((b.y - a.y) / span) * distance };
  };
  const [start, end] = [towards(from, bend, gap), towards(to, bend, gap)];
  const point = ({ x, y }: { x: number; y: number }) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const head = (tip: { x: number; y: number }) => {
    const size = isNear ? half / 2 : Math.min(11, length / 5);
    const angle = Math.atan2(tip.y - bend.y, tip.x - bend.x);
    const wing = (turn: number) => point({ x: tip.x - size * Math.cos(angle + turn), y: tip.y - size * Math.sin(angle + turn) });
    return `M${wing(0.5)}L${point(tip)}L${wing(-0.5)}`;
  };
  const heads = [relation !== 'in' ? head(end) : '', relation !== 'out' ? head(start) : ''].join('');
  const marks = Array.from({ length: ARROW_MARKS + 1 }, (_, i): Rect => {
    const t = i / ARROW_MARKS;
    const along = (axis: 'x' | 'y') => (1 - t) ** 2 * start[axis] + 2 * t * (1 - t) * bend[axis] + t ** 2 * end[axis];
    const [x, y] = [along('x'), along('y')];
    return { left: x - ARROW_CLEARANCE, right: x + ARROW_CLEARANCE, top: y - ARROW_CLEARANCE, bottom: y + ARROW_CLEARANCE };
  });
  return { d: `M${point(start)}Q${point(bend)} ${point(end)}${heads}`, marks };
}

function pictureGroups(scene: Scene, data: Dataset, box: Box): Picture {
  const { places, labels, labelSize } = packGroups(groupsOf(scene, data), box);
  const placements = data.codes.map((iso3) => places.get(iso3) ?? ABSENT);
  const detailSize = labelSize * DETAIL_SIZE;
  const words = labels.flatMap(({ lines, colour, count, x, y, detail }): Words[] => {
    const last = lines.length - 1;
    const end = y + last * labelSize * LINE_HEIGHT;
    return [
      ...lines.map((text, i): Words => ({
        kind: 'group', text, count: i === last ? count : undefined, swatch: i === 0 ? colour : undefined,
        x: colour ? x + labelSize * SWATCH_SHARE : x, y: y + i * labelSize * LINE_HEIGHT, size: labelSize,
      })),
      ...detail.map((line, i): Words => ({ kind: 'detail', text: line, x, y: end + labelSize * 1.15 * (i + 1), size: detailSize })),
    ];
  });

  return {
    placements,
    under: [],
    over: [],
    words,
    bottom: Math.max(...placements.map((place) => rectOf(place).bottom), ...words.map(({ y }) => y)),
  };
}

function pictureMatrix(scene: Scene, data: Dataset, box: Box): Picture & { matrix: MatrixPlan } {
  const found = data.communities(scene.snapshot)!;
  const matrix = layMatrix(found, data.codes, box);
  const { left, top, side, cell, starts, blocks, order } = matrix;
  const ends = blocks.map(({ first, count }) => ({ start: starts[first], end: starts[first + count - 1] + cell }));
  const middles = ends.map(({ start, end }) => (start + end) / 2);

  const names = [[...found.groups.map(({ id }) => groupName(id)), NO_GROUP], [...found.groups.map(({ id }) => groupPlace(id)), NO_GROUP]];
  const [largest, labelGap] = isNarrow(box) ? [12, 20] : [15, 22];
  // A phone has room for the names, but not for the number of members too.
  const wrapNames = (texts: string[], size: number) =>
    blocks.map(({ count }, i) => wrapText(isNarrow(box) ? texts[i] : `${texts[i]} ${count}`, left - labelGap - 4, size));
  const sizeOf = (texts: string[]) => Math.min(largest, side / (wrapNames(texts, largest).flat().length * LINE_HEIGHT));
  const fitting = names.find((texts) => sizeOf(texts) >= SMALLEST_LABEL) ?? names.at(-1)!;
  const labelSize = sizeOf(fitting);
  const lineHeight = labelSize * LINE_HEIGHT;
  const texts = wrapNames(fitting, labelSize);
  const spare = side - texts.flat().length * lineHeight;
  const nameGap = Math.min(MAX_NAME_GAP, Math.max(0, spare / texts.length));
  const heights = texts.map((lines) => lines.length * lineHeight + nameGap);
  const tops = stack(heights.map((height, i) => top + middles[i] - height / 2), heights, top + side);
  const labels = texts.flatMap((lines, i) => lines.map((text, line): Words => (
    { kind: 'name', text, x: left - labelGap, y: tops[i] + labelSize * 0.95 + line * lineHeight, size: labelSize, anchor: 'end' }
  )));
  // A name that had to make room for another is tied to the middle of its own rows.
  const leaders = texts.flatMap((lines, i): Stroke[] => {
    const [middle, target] = [tops[i] + (lines.length * lineHeight) / 2, top + middles[i]];
    if (Math.abs(target - middle) < lineHeight / 2) return [];
    return [{ kind: 'leader', d: segment(left - labelGap + 2, middle, left - LEADER_END, target) }];
  });
  const captions: Words[] = isNarrow(box) ? [
    { kind: 'tick', text: 'Passport', x: left - labelGap, y: top - 14, size: textSizes(box).small, anchor: 'end' },
    { kind: 'tick', text: 'Place to enter, % open', x: left, y: top - 14, size: textSizes(box).small },
  ] : [
    { kind: 'tick', text: 'Passport', x: left - 22, y: top - 12, size: labelSize, anchor: 'end' },
    { kind: 'tick', text: 'Destination, in the same order', x: left, y: top - 20, size: labelSize },
  ];
  const shares = data.doorShares(scene.snapshot).flatMap(({ shares: row }, i) => row.flatMap((share, j): Words[] => {
    const [height, width] = [ends[i].end - ends[i].start, ends[j].end - ends[j].start];
    const text = `${Math.round(share)}%`;
    const size = Math.max(SMALLEST_SHARE, Math.min(26, height * 0.42, width * 0.42));
    if (size * LINE_HEIGHT > height || textWidth(text, size) > width) return [];
    return [{ kind: 'share', text, x: left + middles[j], y: top + middles[i] + size * 0.35, size, anchor: 'middle' }];
  }));

  const own = starts[order.indexOf(scene.reader)];
  const row = { left, right: left + side, top: top + own, bottom: top + own + cell };
  const column = { left: left + own, right: left + own + cell, top, bottom: top + side };
  return {
    placements: matrix.placements,
    matrix,
    under: [],
    over: [...[row, column].map((rect): Stroke => ({ kind: 'frame', d: frame(rect) })), ...leaders],
    words: [...labels, ...captions, ...shares],
    bottom: top + side,
  };
}

/** The smallest figure in a block that can be read on a phone, in pixels. A block without room for it shows only its colours. */
const SMALLEST_SHARE = 11;

/** Where a leader line stops, just before the marks of the rows. */
const LEADER_END = 11;

/** Most space under the name of a group beside the matrix, so that two names do not read as one. */
const MAX_NAME_GAP = 5;

/** Texts in their order without overlap, each as close to the place it wants as the others and the end allow. */
function stack(wanted: number[], heights: number[], end: number): number[] {
  const tops: number[] = [];
  wanted.forEach((top, i) => tops.push(i === 0 ? top : Math.max(top, tops[i - 1] + heights[i - 1])));
  tops.reduceRight((below, top, i) => (tops[i] = Math.min(top, below - heights[i])), end);
  return tops;
}

/** A list about one country, or about two, leaves them out: the words beside the picture name them. */
function groupsOf(scene: Scene, data: Dataset): Group[] {
  const { layout, subject, other, snapshot, direction, spotlight, colour } = scene;
  switch (layout) {
    case 'by-access': {
      const queues = data.queues(snapshot, subject, direction);
      return queues.map(({ code, members }) => ({ text: data.category(code).label, members }));
    }
    case 'by-relation': {
      const relations = data.relations(snapshot, subject);
      return relations.map(({ relation, members }) => ({ text: relationLabel(relation, scene, data), members }));
    }
    case 'by-comparison': {
      const groups = data.comparison(snapshot, subject, other!, direction);
      return groups.map(({ relation, members }) => ({ text: comparisonLabel(relation, scene, data), members }));
    }
    case 'by-community': {
      const found = data.communities(snapshot);
      if (!found) return [{ text: NO_GROUPS_KNOWN, members: data.codes }];
      const isColoured = colour === 'community';
      const groups = [
        ...found.groups.map(({ id, members }) => ({ id, text: groupName(id), shortText: groupPlace(id), members, colour: isColoured ? undefined : communityColour(id) })),
        { text: NO_GROUP, members: found.ungrouped, colour: isColoured ? undefined : palette.ungrouped },
      ];
      if (colour === 'relation') return groups.map((group) => sortByRelation(group, scene, data));
      if (spotlight.length > 0) return groups.map((group) => spotlightFirst(group, spotlight, data));
      return isColoured ? groups.map((group) => withContinents(group, data)) : groups;
    }
    default: {
      const byRegion = Map.groupBy(data.countries, (country) => country.region);
      return [...byRegion].map(([text, countries]) => ({ text, members: countries.map((country) => country.iso3) }));
    }
  }
}

function withContinents(group: Group, data: Dataset): Group {
  const detail = capitalised(spreadOf(group, data));
  return { ...group, detail, shortDetail: detail.split(/,| and /)[0] };
}

/** Members in the same relation stand together, so their number can be seen and not only read. */
function sortByRelation({ members, ...group }: Group, scene: Scene, data: Dataset): Group {
  const order = [undefined, 'both', 'out', 'in', 'neither', 'unknown'];
  const rank = (iso3: Iso3) => order.indexOf(data.relation(scene.snapshot, scene.subject, iso3));
  return { ...group, members: members.toSorted((a, b) => rank(a) - rank(b)), detail: relationSummary(members, scene, data), shortDetail: twoWayDoors(members, scene, data) };
}

function spotlightFirst({ members, ...group }: Group, spotlight: readonly Iso3[], data: Dataset): Group {
  const lit = members.filter((iso3) => spotlight.includes(iso3));
  const rest = members.filter((iso3) => !spotlight.includes(iso3));
  return { ...group, members: [...lit, ...rest], detail: lit.map((iso3) => data.country(iso3).name).join(', ') };
}
