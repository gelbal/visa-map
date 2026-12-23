// ABOUTME: The explorer's choices in plain words, and what each one does to the scene.
// ABOUTME: Keeps layout and colour in step, so no choice can lead to a picture that makes no sense.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import { topPassport } from './examples.ts';
import { barLayouts, baseScene, LATEST, type Colour, type Direction, type Layout, type Scene, type SceneChange } from './scene.ts';

/** `lanes` stands for whichever layout sorts countries by the colour on screen. */
export const arrangements = {
  map: 'Map',
  tiles: 'Tiles',
  lanes: 'Lanes',
  'by-community': 'Groups',
  'by-region': 'Regions',
  'by-doors': 'Ranking',
  'by-people': 'By population',
  'by-balance': 'Both directions',
  'by-year': 'Since 2018',
  matrix: 'Every rule',
} as const;
export type Arranged = keyof typeof arrangements;

export const colourNames: Partial<Record<Colour, string>> = {
  access: 'Entry rules',
  openness: 'Number of doors',
  admission: 'Who is let in',
  relation: 'One-way or two-way',
  comparison: 'Two passports',
  community: 'Groups',
};

export const directionNames: Record<Direction, string> = { out: 'As a passport', in: 'As a destination' };

const laneOf: Record<Colour, Layout> = {
  access: 'by-access',
  admission: 'by-doors',
  relation: 'by-relation',
  comparison: 'by-comparison',
  community: 'by-community',
  openness: 'by-doors',
  plain: 'tiles',
};
const lanes: Layout[] = ['by-access', 'by-relation', 'by-comparison'];

/** Charts say what their marks mean by position, so each one brings its own colour. */
const chartColour: Partial<Record<Layout, Colour>> = {
  'by-doors': 'openness',
  'by-people': 'openness',
  'by-balance': 'openness',
  'by-year': 'plain',
  matrix: 'community',
};

export function arrangedAs({ layout }: Scene): Arranged {
  return lanes.includes(layout) ? 'lanes' : (layout as Arranged);
}

export function chooseArrangement(scene: Scene, choice: Arranged): SceneChange {
  const colour = scene.colour === 'plain' ? 'openness' : scene.colour;
  if (choice === 'lanes') return { layout: laneOf[colour], colour };
  if (colour === 'admission' && barLayouts.includes(choice)) return { layout: choice, colour };
  return { layout: choice, colour: chartColour[choice] ?? colour };
}

export function chooseColour(scene: Scene, colour: Colour, data: Dataset): SceneChange {
  if (colour === 'admission' && barLayouts.includes(scene.layout)) return { layout: scene.layout, colour, direction: 'out' };
  const isChart = chartColour[scene.layout] !== undefined;
  const layout = isChart ? 'tiles' : lanes.includes(scene.layout) ? laneOf[colour] : scene.layout;
  const other = scene.other ?? (scene.subject === scene.reader ? topPassport(scene.subject, data) : scene.reader);
  if (colour === 'admission') return { layout, colour, direction: 'out' };
  return colour === 'comparison' ? { layout, colour, other } : { layout, colour };
}

/** Other countries were in no group in another year, so a light on them has to move along. */
export function chooseYear({ snapshot, spotlight }: Scene, id: string, data: Dataset): SceneChange {
  const ungroupedIn = (year: string) => data.communities(year)?.ungrouped ?? [];
  const isOnUngrouped = spotlight.length > 0 && String(spotlight) === String(ungroupedIn(snapshot));
  return { snapshot: id === data.meta.latestSnapshot ? LATEST : id, spotlight: isOnUngrouped ? ungroupedIn(id) : spotlight };
}

export function usesDirection({ layout, colour }: Scene): boolean {
  if (layout === 'by-balance') return false;
  return colour === 'openness' || colour === 'access' || colour === 'comparison';
}

export interface StartingPoint {
  label: string;
  text: string;
  scene: (reader: Iso3, data: Dataset) => SceneChange;
}

const SMALL_STATE = 1_000_000;
const start = (reader: Iso3, change: SceneChange): SceneChange => ({ ...baseScene, subject: reader, ...change });

export const startingPoints: StartingPoint[] = [
  {
    label: 'The Middle East',
    text: 'One region, split across the groups',
    scene: (reader) => start(reader, { colour: 'community', focus: 'middle-east' }),
  },
  {
    label: 'Small states',
    text: 'Under a million people, and hard to find on a map',
    scene: (reader, data) =>
      start(reader, {
        layout: 'tiles',
        spotlight: data.countries.filter(({ population }) => population < SMALL_STATE).map(({ iso3 }) => iso3),
      }),
  },
  {
    label: 'In no group',
    text: 'Passports without a two-way door that needs no visa',
    scene: (reader, data) =>
      start(reader, { layout: 'by-community', colour: 'community', spotlight: data.communities(LATEST)!.ungrouped }),
  },
  {
    label: 'Closed borders',
    text: 'The same doors in November 2020',
    scene: (reader) => start(reader, { layout: 'by-access', colour: 'access', snapshot: '2020-11' }),
  },
];
