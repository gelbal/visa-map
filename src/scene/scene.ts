// ABOUTME: The scene is the single typed description of what the visual shows.
// ABOUTME: Story steps and explorer controls both produce scenes; the visual only ever reads one.
import type { Iso3 } from '../data/contract.ts';
import type { RegionId } from '../geometry/regions.ts';

export const layouts = [
  'map', 'tiles', 'by-access', 'by-relation', 'by-comparison', 'by-community', 'by-region',
  'by-doors', 'by-people', 'by-balance', 'by-year', 'matrix',
] as const;
export type Layout = (typeof layouts)[number];
/** Here the height of a bar counts doors, so the colour can say something else. */
export const barLayouts: readonly Layout[] = ['by-doors', 'by-people'];

export const colours = ['openness', 'access', 'admission', 'relation', 'comparison', 'community', 'plain'] as const;
export type Colour = (typeof colours)[number];

/** Out is a country as a passport: where can its citizens go? In is a country as a destination: who may come? */
export const directions = ['out', 'in'] as const;
export type Direction = (typeof directions)[number];

export interface Scene {
  /** Where the countries stand. */
  layout: Layout;
  /** What their colour means. */
  colour: Colour;
  /** The reader's own passport: always orange, and the only thing that is. */
  reader: Iso3;
  /** The country whose doors the scene is about. Usually the reader's. */
  subject: Iso3;
  /** A second country to compare the subject with. */
  other: Iso3 | null;
  /** Which way through the door the counts and the rules are read. */
  direction: Direction;
  /** Which snapshot from meta.json, or the latest one. */
  snapshot: string;
  /** Which part of the world the map is zoomed to. */
  focus: RegionId;
  /** Countries to keep bright while the others fade. Empty means nobody fades. */
  spotlight: readonly Iso3[];
}

export type SceneChange = Partial<Omit<Scene, 'reader'>>;

export const LATEST = 'latest';

/** Followed until the reader chooses. Türkiye has plenty of every relation: both ways, in, out and closed. */
export const DEFAULT_PASSPORT: Iso3 = 'TUR';

export const baseScene: Scene = {
  layout: 'map',
  colour: 'openness',
  reader: DEFAULT_PASSPORT,
  subject: DEFAULT_PASSPORT,
  other: null,
  direction: 'out',
  snapshot: LATEST,
  focus: 'world',
  spotlight: [],
};

/** With some countries in the spotlight the rest step back, but never the reader or the country the scene is about. */
export function isLit(iso3: Iso3, { spotlight, reader, subject, other }: Scene): boolean {
  return spotlight.length === 0 || [reader, subject, other, ...spotlight].includes(iso3);
}

/** A complete scene about the reader's passport, apart from what the change says. */
export function sceneFor(reader: Iso3, change: Partial<Scene> = {}): Scene {
  return { ...baseScene, reader, subject: reader, ...change };
}
