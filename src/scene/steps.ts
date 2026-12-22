// ABOUTME: The type of a story step, and the steps of the story in reading order, as set out in docs/storyboard.md.
// ABOUTME: A step returns a complete scene, so no step can inherit anything from the one before it.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import { doorExamples, tradeFor } from './examples.ts';
import { FIRST_YEAR, sceneFor, type Scene } from './scene.ts';

export interface Step {
  id: string;
  scene: (reader: Iso3, data: Dataset) => Scene;
}

/** Members of the scattered group that this project found in 2014. */
export const GROUP_OF_2014: Iso3[] = ['ALB', 'BIH', 'BOL', 'CHL', 'ISR', 'MKD', 'MNE', 'PHL', 'SRB', 'THA', 'TUR'];

export const EXPLORER = 'explore';

function trade(reader: Iso3, data: Dataset): Partial<Scene> {
  const { from, to } = tradeFor(reader, data);
  return { subject: from, other: to, colour: 'comparison' };
}

export const steps: Step[] = [
  { id: 'choose', scene: (reader) => sceneFor(reader) },
  { id: 'your-doors', scene: (reader) => sceneFor(reader, { colour: 'access' }) },
  { id: 'your-queues', scene: (reader) => sceneFor(reader, { colour: 'access', layout: 'by-access' }) },
  { id: 'afghanistan-map', scene: (reader, data) => sceneFor(reader, trade(reader, data)) },
  { id: 'afghanistan-tiles', scene: (reader, data) => sceneFor(reader, { ...trade(reader, data), layout: 'tiles' }) },
  { id: 'passports-ranked', scene: (reader) => sceneFor(reader, { layout: 'by-doors' }) },
  { id: 'people-ranked', scene: (reader) => sceneFor(reader, { layout: 'by-people' }) },
  { id: 'both-directions', scene: (reader) => sceneFor(reader, { layout: 'by-balance' }) },
  {
    id: 'two-doors',
    scene: (reader, data) =>
      sceneFor(reader, { layout: 'tiles', colour: 'relation', spotlight: doorExamples(reader, data).map(({ iso3 }) => iso3) }),
  },
  { id: 'one-way', scene: (reader) => sceneFor(reader, { colour: 'relation', layout: 'by-relation' }) },
  { id: 'groups', scene: (reader) => sceneFor(reader, { colour: 'community', layout: 'by-community' }) },
  { id: 'every-rule', scene: (reader) => sceneFor(reader, { colour: 'community', layout: 'matrix' }) },
  { id: 'between-groups', scene: (reader) => sceneFor(reader, { colour: 'relation', layout: 'by-community' }) },
  { id: 'over-time', scene: (reader) => sceneFor(reader, { colour: 'plain', layout: 'by-year' }) },
  {
    id: 'scattered-group',
    scene: (reader) =>
      sceneFor(reader, { colour: 'community', layout: 'by-community', snapshot: FIRST_YEAR, spotlight: GROUP_OF_2014 }),
  },
  { id: 'groups-since-2014', scene: (reader) => sceneFor(reader, { colour: 'community-in-2014', layout: 'by-community' }) },
  { id: EXPLORER, scene: (reader) => sceneFor(reader, { colour: 'community', layout: 'by-community' }) },
];
