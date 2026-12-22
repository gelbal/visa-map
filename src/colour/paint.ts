// ABOUTME: Decides how each country is painted in a scene.
// ABOUTME: The reader's passport is always orange; missing data is always an outline, never a colour.
import type { AccessCode } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import { FIRST_YEAR, isLit, type Scene } from '../scene/scene.ts';
import { doorBands, palette } from './palette.ts';

export interface Paint {
  fill: string;
  /** Diagonal lines on top: a visa that is applied for online. */
  hatched: boolean;
  /** Dotted outline: no data. */
  outlined: boolean;
  /** Solid ring: the country the scene is about, when that is not the reader's. */
  ringed: boolean;
  /** Dashed ring: the country could belong to two groups. */
  dashed: boolean;
  faded: boolean;
}

/** One paint per country, in the order of countries.json. */
export function paintCountries(scene: Scene, data: Dataset): Paint[] {
  const { reader, subject, other, snapshot, direction } = scene;
  const colourOf = colourRule(scene, data);
  return data.codes.map((iso3) => {
    const isReader = iso3 === reader;
    const isSubject = iso3 === subject || iso3 === other;
    const fill = isReader ? palette.selected : (colourOf(iso3) ?? palette.unknown);
    return {
      fill,
      hatched: !isReader && scene.colour === 'access' && isOnline(data.rule(direction, snapshot, subject, iso3)),
      outlined: fill === palette.unknown && !isSubject,
      ringed: isSubject && !isReader,
      dashed: showsGroups(scene) && data.isBetweenGroups(snapshot, iso3),
      faded: !isLit(iso3, scene),
    };
  });
}

/** Groups of today, by place or by colour. */
function showsGroups({ layout, colour }: Scene): boolean {
  return layout !== 'matrix' && (colour === 'community' || (colour === 'community-in-2014' && layout === 'by-community'));
}

export function doorColour(doors: number): string {
  return palette.open[doorBands.filter((threshold) => doors >= threshold).length];
}

/** Returns undefined for a country the data says nothing about. */
function colourRule({ colour, subject, other, snapshot, direction }: Scene, data: Dataset): (iso3: string) => string | undefined {
  switch (colour) {
    case 'openness':
      return (iso3) => doorColour(data.doors(direction, snapshot, iso3));
    case 'plain':
      return () => palette.plain;
    case 'access':
      return (iso3) => accessColour(data.rule(direction, snapshot, subject, iso3));
    case 'relation':
      return (iso3) => palette.relation[data.relation(snapshot, subject, iso3) ?? 'unknown'];
    case 'comparison':
      return (iso3) => palette.relation[data.compared(snapshot, subject, other!, iso3, direction) ?? 'unknown'];
    case 'community':
    case 'community-in-2014': {
      const found = data.communities(colour === 'community' ? snapshot : FIRST_YEAR);
      if (!found) return () => undefined;
      const groupOf = new Map(found.groups.flatMap(({ id, members }) => members.map((iso3) => [iso3, id])));
      return (iso3) => (groupOf.has(iso3) ? communityColour(groupOf.get(iso3)!) : palette.ungrouped);
    }
  }
}

export function accessColour(code: AccessCode): string | undefined {
  return (palette.access as Partial<Record<AccessCode, string>>)[code];
}

export function communityColour(group: string): string | undefined {
  return (palette.communities as Record<string, string>)[group];
}

export function isOnline(code: AccessCode): boolean {
  return code === 'E' || code === 'V';
}
