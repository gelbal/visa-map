// ABOUTME: Picks the examples that the story shows each reader: one door of each kind, and a passport to compare with.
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

/** Speaks for the Schengen area, whose members all let in the same passports: the one with the most people. */
export const SCHENGEN_HOST: Iso3 = 'DEU';
/** The country in West and Central Africa with the widest gap between the passports it lets in and the others. */
export const FLIPPED_HOST: Iso3 = 'TGO';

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

/** The passport to compare with until the reader picks one: the one with the fewest doors, or for its holders the one with the most. */
export function defaultOther(reader: Iso3, data: Dataset): Iso3 {
  return reader === FEWEST_DOORS ? topPassport(reader, data) : FEWEST_DOORS;
}

/** The passport that opens the most doors, apart from the one it will be compared with. */
export function topPassport(apartFrom: Iso3, data: Dataset): Iso3 {
  return highest(data.codes.filter((iso3) => iso3 !== apartFrom), (iso3) => data.openDoors(LATEST, iso3));
}

function highest(codes: Iso3[], valueOf: (iso3: Iso3) => number): Iso3 {
  return codes.reduce((best, iso3) => (valueOf(iso3) > valueOf(best) ? iso3 : best));
}
