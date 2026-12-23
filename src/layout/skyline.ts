// ABOUTME: Lays every country out as a bar for the first screen, in one of three pictures of the same data.
// ABOUTME: One door is as high in every picture, so the bars can be compared from one picture to the next.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import { factAbout, groupName, groupPlace } from '../data/facts.ts';
import { LATEST, sceneFor, type Scene, type SceneChange } from '../scene/scene.ts';
import { rectOf } from './drawing.ts';
import { TILE, type Placement } from './placement.ts';

export const pictures = ['doors', 'people', 'groups'] as const;
export type SkylinePicture = (typeof pictures)[number];

/** Side of the square that holds the bars. The page stretches it to its own width and height. */
export const SIDE = 1000;
/** Share of a bar's room that stays empty beside it. */
const GAP = 0.14;
/** Room between two groups, in bars. */
const GROUP_GAP = 3;

const scenes: Record<SkylinePicture, SceneChange> = {
  doors: { layout: 'by-doors' },
  people: { layout: 'by-people' },
  groups: { layout: 'by-community', colour: 'community' },
};

/** The scene of the story that shows the same thing. It gives the bars their colours and their words. */
export const skylineScene = (picture: SkylinePicture, reader: Iso3): Scene => sceneFor(reader, scenes[picture]);

/** What follows the name of a country: the doors that its height counts, then what its width or its place means. */
export function skylineFact(picture: SkylinePicture, iso3: Iso3, data: Dataset): string {
  if (picture !== 'groups') return factAbout(iso3, skylineScene(picture, iso3), data);
  const group = data.groupOf(LATEST, iso3);
  return `${skylineFact('doors', iso3, data)}, in ${group ? `the ${groupName(group.id)}` : 'no group'}`;
}

export interface Skyline {
  /** In the order of countries.json, so a bar stays the same country in every picture. */
  bars: Placement[];
  /** The room of each group, up to the next one, in the picture that has them. */
  groups: { name: string; left: number; right: number }[];
}

export function laySkyline(picture: SkylinePicture, data: Dataset): Skyline {
  const isPeople = picture === 'people';
  const doors = (iso3: Iso3) => data.openDoors(LATEST, iso3);
  const mostDoors = Math.max(...data.codes.map(doors));
  const weight = (iso3: Iso3) => (isPeople ? data.country(iso3).population : 1);

  const { groups, ungrouped } = data.communities(LATEST)!;
  const shown = picture === 'groups' ? groups : [];
  const blocks = shown.length > 0 ? [...shown.map(({ members }) => members), ungrouped] : [data.codes];
  const room = data.codes.reduce((sum, iso3) => sum + weight(iso3), (blocks.length - 1) * GROUP_GAP);
  // Next to a gap, the bar of a small population would vanish. The last bar needs none, so the row ends at the edge.
  const share = isPeople ? 1 : 1 - GAP;
  const unit = SIDE / (room - (1 - share));

  const placed = new Map<Iso3, Placement>();
  let left = 0;
  for (const block of blocks) {
    for (const iso3 of block.toSorted((a, b) => doors(a) - doors(b))) {
      const width = weight(iso3) * share * unit;
      const height = (doors(iso3) / mostDoors) * SIDE;
      placed.set(iso3, { x: left + width / 2, y: SIDE - height / 2, scaleX: width / TILE, scaleY: height / TILE, tileness: 1, asDot: true });
      left += weight(iso3) * unit;
    }
    left += GROUP_GAP * unit;
  }

  const starts = shown.map(({ members }) => Math.min(...members.map((iso3) => rectOf(placed.get(iso3)!).left)));
  return {
    bars: data.codes.map((iso3) => placed.get(iso3)!),
    groups: shown.map(({ id }, i) => ({ name: groupPlace(id), left: starts[i], right: starts[i + 1] ?? SIDE })),
  };
}
