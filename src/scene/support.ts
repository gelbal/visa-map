// ABOUTME: Knows which scenes the data can support, above all which years a view may show.
// ABOUTME: Turns an impossible scene, such as one from a mistyped link, into the closest possible one.
import type { Dataset } from '../data/dataset.ts';
import { LATEST, type Colour, type Layout, type Scene } from './scene.ts';

/** These views ask whether a door is open, so the rules of the date have to say so. */
const LAYOUTS_ABOUT_OPEN_DOORS: Layout[] = ['by-doors', 'by-people', 'by-balance', 'by-relation', 'by-comparison', 'matrix'];
const COLOURS_ABOUT_OPEN_DOORS: Colour[] = ['openness', 'admission', 'relation', 'comparison'];

/** Whether the data of a date can answer what a view asks. */
export function canShow({ layout, colour }: Scene, snapshot: string, data: Dataset): boolean {
  if (layout === 'by-year') return false;
  const needsGroups = layout === 'by-community' || layout === 'matrix' || colour === 'community';
  if (needsGroups && !data.communities(snapshot)) return false;
  const isAboutOpenDoors = LAYOUTS_ABOUT_OPEN_DOORS.includes(layout) || COLOURS_ABOUT_OPEN_DOORS.includes(colour);
  return !isAboutOpenDoors || data.snapshot(snapshot).comparable.opensDoor;
}

/** Today the members of the Schengen area all let in the same passports, so in a picture of who is let in one of them speaks for all. */
export function speaksForSchengen({ colour, subject, snapshot }: Scene, data: Dataset): boolean {
  return colour === 'admission' && data.country(subject).schengen && data.snapshotId(snapshot) === data.meta.latestSnapshot;
}

export function settle(scene: Scene, data: Dataset): Scene {
  const settled = { ...scene };
  if (scene.layout !== 'map') settled.focus = 'world';
  if (scene.other === scene.subject) settled.other = null;
  if (settled.other === null) {
    if (scene.colour === 'comparison') settled.colour = 'access';
    if (scene.layout === 'by-comparison') settled.layout = 'by-access';
  }
  // Who is let in is a question to the country itself, so the bars beside it always count the doors of passports.
  if (scene.colour === 'admission') settled.direction = 'out';
  const isLatest = data.snapshotId(scene.snapshot) === data.meta.latestSnapshot;
  if (isLatest || !canShow(settled, scene.snapshot, data)) settled.snapshot = LATEST;
  return settled;
}
