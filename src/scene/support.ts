// ABOUTME: Knows which scenes the data can support, above all which years a view may show.
// ABOUTME: Turns an impossible scene, such as one from a mistyped link, into the closest possible one.
import type { Dataset } from '../data/dataset.ts';
import { LATEST, type Colour, type Layout, type Scene } from './scene.ts';

/** These views ask whether a door is open, so the rules of the date have to say so. */
const LAYOUTS_ABOUT_OPEN_DOORS: Layout[] = ['by-doors', 'by-people', 'by-balance', 'by-relation', 'by-comparison', 'matrix'];
const COLOURS_ABOUT_OPEN_DOORS: Colour[] = ['openness', 'relation', 'comparison'];

/** Rebuilt rules are good enough to find groups with, but not to quote one by one. */
const LAYOUTS_ABOUT_GROUPS: Layout[] = ['by-community', 'map', 'tiles', 'by-region'];
const COLOURS_ABOUT_GROUPS: Colour[] = ['community', 'community-in-2014'];

/** Whether the data of a date can answer what a view asks. */
export function canShow({ layout, colour }: Scene, snapshot: string, data: Dataset): boolean {
  if (layout === 'by-year') return false;
  const needsGroups = layout === 'by-community' || layout === 'matrix' || colour === 'community';
  if (needsGroups && !data.communities(snapshot)) return false;
  if (data.snapshot(snapshot).reconstructed) return LAYOUTS_ABOUT_GROUPS.includes(layout) && COLOURS_ABOUT_GROUPS.includes(colour);
  const isAboutOpenDoors = LAYOUTS_ABOUT_OPEN_DOORS.includes(layout) || COLOURS_ABOUT_OPEN_DOORS.includes(colour);
  return !isAboutOpenDoors || data.snapshot(snapshot).comparable.opensDoor;
}

export function settle(scene: Scene, data: Dataset): Scene {
  const settled = { ...scene };
  if (scene.layout !== 'map') settled.focus = 'world';
  if (scene.other === scene.subject) settled.other = null;
  if (settled.other === null) {
    if (scene.colour === 'comparison') settled.colour = 'access';
    if (scene.layout === 'by-comparison') settled.layout = 'by-access';
  }
  const isLatest = data.snapshotId(scene.snapshot) === data.meta.latestSnapshot;
  if (isLatest || !canShow(settled, scene.snapshot, data)) settled.snapshot = LATEST;
  return settled;
}
