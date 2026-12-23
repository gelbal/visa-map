// ABOUTME: Decides what the legend of a scene explains: only colours that appear and are not labelled already.
// ABOUTME: Every colour comes with words, so nothing depends on seeing the colour.
import type { Dataset, RelationGroup } from '../data/dataset.ts';
import { admissionHost, comparisonLabel, groupName, groupPlace, NO_GROUP, relationLabel } from '../data/facts.ts';
import type { Scene } from '../scene/scene.ts';
import { accessColour, admissionColour, communityColour, isOnline } from './paint.ts';
import { palette } from './palette.ts';

export interface LegendEntry {
  text: string;
  /** For a picture without room for all of the text. */
  shortText?: string;
  colour: string | undefined;
  hatched?: boolean;
  dashed?: boolean;
}

export interface LegendContent {
  /** Set for the door scale, which has steps instead of entries. */
  scaleTitle?: string;
  entries: LegendEntry[];
}

const NOTHING: LegendContent = { entries: [] };

export function legendFor(scene: Scene, data: Dataset): LegendContent {
  const { layout, colour, subject, other, snapshot, direction } = scene;
  if (layout === 'by-balance' || layout === 'by-year') return NOTHING;
  const inRelation = (groups: RelationGroup[], label: typeof relationLabel) =>
    groups.map(({ relation }) => ({ text: label(relation, scene, data), colour: palette.relation[relation] }));
  const present = (groups: RelationGroup[]) => groups.filter(({ members }) => members.length > 0);

  if (layout === 'matrix') {
    return { entries: inRelation([{ relation: 'both', members: [] }, { relation: 'out', members: [] }, { relation: 'in', members: [] }, { relation: 'neither', members: [] }], matrixLabel) };
  }
  switch (colour) {
    case 'openness':
      if (layout === 'by-doors' || layout === 'by-people') return NOTHING;
      return { scaleTitle: direction === 'out' ? 'Doors a passport opens' : 'Passports a country lets in', entries: [] };
    case 'access':
      if (layout === 'by-access') return NOTHING;
      return {
        entries: data.queues(snapshot, subject, direction).map(({ code }) => ({
          text: data.category(code).label,
          colour: accessColour(code),
          hatched: isOnline(code),
        })),
      };
    case 'admission': {
      const host = admissionHost(scene, data);
      const sides = [true, false].filter((isLetIn) => (
        data.codes.some((iso3) => iso3 !== subject && data.letsIn(snapshot, subject, iso3) === isLetIn)
      ));
      // Next to its opposite, the second entry needs no name, and both fit on one line of a phone.
      const refusal = sides.length === 1 ? `Not let in by ${host}` : 'Not let in';
      return {
        entries: sides.map((isLetIn) => ({ text: isLetIn ? `Let in by ${host}` : refusal, colour: admissionColour(isLetIn) })),
      };
    }
    case 'relation':
      return layout === 'by-relation' ? NOTHING : { entries: inRelation(present(data.relations(snapshot, subject)), relationLabel) };
    case 'comparison':
      if (layout === 'by-comparison' || !other) return NOTHING;
      return { entries: inRelation(present(data.comparison(snapshot, subject, other, direction)), comparisonLabel) };
    case 'community': {
      const between = { text: 'Dashed: between groups', colour: palette.paper, dashed: true };
      if (layout === 'by-community') return { entries: [between] };
      return { entries: [...groupColours(snapshot, data), between] };
    }
    case 'plain':
      return NOTHING;
  }
}

function groupColours(snapshot: string, data: Dataset): LegendEntry[] {
  const groups = data.communities(snapshot)?.groups ?? [];
  return [...groups.map(({ id }) => ({ text: groupName(id), shortText: groupPlace(id), colour: communityColour(id) })), { text: NO_GROUP, colour: palette.ungrouped }];
}

/** In the grid of all rules, the row is the passport and the column is the place it wants to enter. */
function matrixLabel(relation: RelationGroup['relation']): string {
  return {
    both: 'Open both ways',
    out: 'Open to the row only',
    in: 'Open to the column only',
    neither: 'Closed both ways',
    unknown: 'No data',
  }[relation];
}

export const hasLegend = (content: LegendContent) => content.scaleTitle !== undefined || content.entries.length > 0;
