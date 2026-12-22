// ABOUTME: Picks the examples that the story shows each reader: one door of each kind, and a passport to trade with.
// ABOUTME: The data decides, so every example is true for the passport the reader chose.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import tileGrid from '../layout/tile-grid.json' with { type: 'json' };
import { LATEST } from './scene.ts';

/** The passport that opens the fewest doors. */
const FEWEST_DOORS: Iso3 = 'AFG';
/** In tiles. Between closer tiles an arrow is too short to see which way it points, and two arrows lie on each other. */
const ROOM_FOR_AN_ARROW = 4;
const KINDS = ['both', 'out', 'in'] as const;

export interface DoorExample {
  relation: (typeof KINDS)[number];
  iso3: Iso3;
}

/** One country for each kind of open door that a passport has. */
export function doorExamples(iso3: Iso3, data: Dataset): DoorExample[] {
  const relations = data.relations(LATEST, iso3);
  const examples: DoorExample[] = [];
  for (const relation of KINDS) {
    const { members } = relations.find((group) => group.relation === relation)!;
    if (members.length > 0) examples.push({ relation, iso3: bestKnown([iso3, ...examples.map((example) => example.iso3)], members, data) });
  }
  return examples;
}

/** The country with the most people, because most readers know it. If all are too close to the others, the furthest one. */
function bestKnown(shown: Iso3[], candidates: Iso3[], data: Dataset): Iso3 {
  const people = (iso3: Iso3) => data.country(iso3).population;
  const distance = (iso3: Iso3) => Math.min(...shown.map((other) => tileDistance(other, iso3)));
  const clear = candidates.filter((iso3) => distance(iso3) >= ROOM_FOR_AN_ARROW);
  return clear.length > 0 ? highest(clear, people) : highest(candidates, distance);
}

function tileDistance(a: Iso3, b: Iso3): number {
  const grid = tileGrid as Record<Iso3, number[]>;
  return Math.hypot(grid[a][0] - grid[b][0], grid[a][1] - grid[b][1]);
}

/** Everyone trades their own passport for an Afghan one. For Afghans the trade starts from the top passport. */
export function tradeFor(reader: Iso3, data: Dataset): { from: Iso3; to: Iso3 } {
  return { from: reader === FEWEST_DOORS ? topPassport(reader, data) : reader, to: FEWEST_DOORS };
}

/** The doors that stay open after the trade. */
export function keptDoors(reader: Iso3, data: Dataset): Iso3[] {
  const { from, to } = tradeFor(reader, data);
  return data.comparison(LATEST, from, to, 'out').find(({ relation }) => relation === 'both')!.members;
}

/** The passport that opens the most doors, apart from the one it will be compared with. */
export function topPassport(apartFrom: Iso3, data: Dataset): Iso3 {
  return highest(data.codes.filter((iso3) => iso3 !== apartFrom), (iso3) => data.openDoors(LATEST, iso3));
}

function highest(codes: Iso3[], valueOf: (iso3: Iso3) => number): Iso3 {
  return codes.reduce((best, iso3) => (valueOf(iso3) > valueOf(best) ? iso3 : best));
}
