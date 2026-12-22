// ABOUTME: Turns a scene into a picture: the place of every country, and the words and lines around them.
// ABOUTME: The only module that knows which layout belongs to which scene.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import { comparisonLabel, NO_GROUP, NO_GROUPS_KNOWN, relationLabel, relationSummary } from '../data/facts.ts';
import type { Camera, WorldMap } from '../geometry/world.ts';
import { FIRST_YEAR, isLit, type Scene } from '../scene/scene.ts';
import { hasLegend, legendFor, type LegendContent } from '../colour/legend.ts';
import { mostImportant, pictureBalance, pictureBars, pictureYears, textSizes, type Picture } from './chart-pictures.ts';
import { drawNames, frame, pin, rectOf, segment, type Stroke, type Words } from './drawing.ts';
import { DETAIL_SIZE, packGroups, type Group } from './groups.ts';
import { LINE_HEIGHT, overlap, placeLabels, textWidth, wrapText, type Rect } from './labels.ts';
import { layMap } from './map.ts';
import { layMatrix, type MatrixPlan } from './matrix.ts';
import { between, blendPlacements, isLow, isNarrow, type Box, type Placement } from './placement.ts';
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
  if (isLow(box)) return 45;
  return isNarrow(box) ? 74 : 60;
}

/** The sizes of the legend in Legend.svelte and WorldFigure.svelte, in pixels: the usual ones, and those for the lowest screens. */
const LEGEND = { padding: 11, line: 22.5, text: 15.3, swatch: 25, gap: 20 };
const LOW_LEGEND = { padding: 7, line: 17, text: 11.2, swatch: 21, gap: 20 };

/** How high the entries of a legend are once they are wrapped, by the same estimate of text that places names. */
export function legendHeight({ title, entries }: LegendContent, box: Box): number {
  const sizes = isLow(box) ? LOW_LEGEND : LEGEND;
  const widths = [...(title ? [textWidth(title, sizes.text)] : []), ...entries.map(({ text }) => sizes.swatch + textWidth(text, sizes.text))];
  if (widths.length === 0) return 0;
  let [lines, used] = [1, 0];
  for (const entry of widths) {
    if (used > 0 && used + entry > box.width) [lines, used] = [lines + 1, 0];
    used += entry + sizes.gap;
  }
  return sizes.padding + lines * sizes.line;
}

export function arrange(scene: Scene, data: Dataset, world: WorldMap, box: Box): Arrangement {
  const legend = legendFor(scene, data);
  const room = hasLegend(legend) ? Math.max(legendRoom(box), legendHeight(legend, box)) : 0;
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
  const pinned = placed.filter(({ mark, rect }) => ![rect, ...marks].some((other) => overlap(mark, other)));
  const pins = pinned.map(({ mark }): Stroke => ({
    kind: 'pin', d: pin({ x: (mark.left + mark.right) / 2, y: (mark.top + mark.bottom) / 2 }),
  }));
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
  const placements = data.codes.map((iso3) => places.get(iso3)!);
  const detailSize = labelSize * DETAIL_SIZE;
  const words = labels.flatMap(({ text, count, x, y, detail }): Words[] => [
    { kind: 'group', text, count, x, y, size: labelSize },
    ...detail.map((line, i): Words => ({ kind: 'detail', text: line, x, y: y + labelSize * 1.15 * (i + 1), size: detailSize })),
  ]);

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

  const names = [...found.groups.map(({ label }) => label), NO_GROUP];
  const [largest, labelGap] = isNarrow(box) ? [11, 20] : [15, 22];
  // A phone has room for the names, but not for the number of members too.
  const wrapNames = (size: number) =>
    blocks.map(({ count }, i) => wrapText(isNarrow(box) ? names[i] : `${names[i]} ${count}`, left - labelGap - 4, size));
  const labelSize = Math.min(largest, side / (wrapNames(largest).flat().length * LINE_HEIGHT));
  const lineHeight = labelSize * LINE_HEIGHT;
  const texts = wrapNames(labelSize);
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
  const captions: Words[] = isNarrow(box) ? [] : [
    { kind: 'tick', text: 'Passport', x: left - 22, y: top - 12, size: labelSize, anchor: 'end' },
    { kind: 'tick', text: 'Destination, in the same order', x: left, y: top - 20, size: labelSize },
  ];
  const shares = data.doorShares(scene.snapshot).flatMap(({ shares: row }, i) => row.flatMap((share, j): Words[] => {
    const room = Math.min(ends[i].end - ends[i].start, ends[j].end - ends[j].start);
    const size = Math.min(26, room * 0.42);
    if (size < 9) return [];
    return [{ kind: 'share', text: `${Math.round(share)}%`, x: left + middles[j], y: top + middles[i] + size * 0.35, size, anchor: 'middle' }];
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

function groupsOf(scene: Scene, data: Dataset): Group[] {
  const { layout, subject, other, snapshot, direction, spotlight, colour } = scene;
  const own = { text: data.country(subject).name, members: [subject], isSubject: true };
  switch (layout) {
    case 'by-access': {
      const queues = data.queues(snapshot, subject, direction);
      return [own, ...queues.map(({ code, members }) => ({ text: data.category(code).label, members }))];
    }
    case 'by-relation': {
      const relations = data.relations(snapshot, subject);
      return [own, ...relations.map(({ relation, members }) => ({ text: relationLabel(relation, scene, data), members }))];
    }
    case 'by-comparison': {
      const pair = { text: `${own.text} and ${data.country(other!).name}`, members: [subject, other!], isSubject: true };
      const groups = data.comparison(snapshot, subject, other!, direction);
      return [pair, ...groups.map(({ relation, members }) => ({ text: comparisonLabel(relation, scene, data), members }))];
    }
    case 'by-community': {
      const found = data.communities(snapshot);
      if (!found) return [{ text: NO_GROUPS_KNOWN, members: data.codes }];
      const groups = [...found.groups.map(({ label, members }) => ({ text: label, members })), { text: NO_GROUP, members: found.ungrouped }];
      if (colour === 'community-in-2014') return groups.map((group) => moversFirst(group, scene, data));
      if (colour === 'relation') return groups.map((group) => sortByRelation(group, scene, data));
      if (spotlight.length > 0) return groups.map((group) => spotlightFirst(group, spotlight, data));
      return groups;
    }
    default: {
      const byRegion = Map.groupBy(data.countries, (country) => country.region);
      return [...byRegion].map(([text, countries]) => ({ text, members: countries.map((country) => country.iso3) }));
    }
  }
}

/** Members in the same relation stand together, so their number can be seen and not only read. */
function sortByRelation({ text, members }: Group, scene: Scene, data: Dataset): Group {
  const order = [undefined, 'both', 'out', 'in', 'neither', 'unknown'];
  const rank = (iso3: Iso3) => order.indexOf(data.relation(scene.snapshot, scene.subject, iso3));
  return { text, members: members.toSorted((a, b) => rank(a) - rank(b)), detail: relationSummary(members, scene, data) };
}

/** Countries that were in another group in the first year stand first, by the group they came from. Their colour says which. */
function moversFirst({ text, members }: Group, { snapshot }: Scene, data: Dataset): Group {
  const now = data.communities(snapshot)!.groups.find(({ label }) => label === text)?.id;
  const moved = members.filter((iso3) => data.groupOf(FIRST_YEAR, iso3)?.id !== now);
  const byOrigin = Map.groupBy(moved, (iso3) => data.groupOf(FIRST_YEAR, iso3)?.id);
  return { text, members: [...[...byOrigin.values()].flat(), ...members.filter((iso3) => !moved.includes(iso3))] };
}

function spotlightFirst({ text, members }: Group, spotlight: readonly Iso3[], data: Dataset): Group {
  const lit = members.filter((iso3) => spotlight.includes(iso3));
  const rest = members.filter((iso3) => !spotlight.includes(iso3));
  return { text, members: [...lit, ...rest], detail: lit.map((iso3) => data.country(iso3).name).join(', ') };
}
