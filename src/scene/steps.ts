// ABOUTME: The type of a story step, and the steps of the story in reading order, as set out in docs/storyboard.md.
// ABOUTME: A step returns a complete scene, so no step can inherit anything from the one before it.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import { defaultOther, doorExamples, FLIPPED_HOST, SCHENGEN_HOST } from './examples.ts';
import { sceneFor, type Scene } from './scene.ts';

export interface Step {
  id: string;
  /** `other` is the passport the reader compares with, if they picked one. */
  scene: (reader: Iso3, data: Dataset, other?: Iso3) => Scene;
}

export const EXPLORER = 'explore';

export const steps: Step[] = [
  { id: 'choose', scene: (reader) => sceneFor(reader) },
  { id: 'your-doors', scene: (reader) => sceneFor(reader, { colour: 'access' }) },
  { id: 'your-queues', scene: (reader) => sceneFor(reader, { colour: 'access', layout: 'by-access' }) },
  {
    id: 'two-passports',
    scene: (reader, data, other = defaultOther(reader, data)) => sceneFor(reader, { colour: 'comparison', other }),
  },
  { id: 'passports-ranked', scene: (reader) => sceneFor(reader, { layout: 'by-doors' }) },
  { id: 'people-ranked', scene: (reader) => sceneFor(reader, { layout: 'by-people' }) },
  { id: 'schengen', scene: (reader) => sceneFor(reader, { layout: 'by-doors', colour: 'admission', subject: SCHENGEN_HOST }) },
  { id: 'ranking-flips', scene: (reader) => sceneFor(reader, { layout: 'by-doors', colour: 'admission', subject: FLIPPED_HOST }) },
  { id: 'both-directions', scene: (reader) => sceneFor(reader, { layout: 'by-balance' }) },
  {
    id: 'two-doors',
    scene: (reader, data) =>
      sceneFor(reader, { layout: 'tiles', colour: 'relation', spotlight: doorExamples(reader, data).map(({ iso3 }) => iso3) }),
  },
  { id: 'one-way', scene: (reader) => sceneFor(reader, { colour: 'relation', layout: 'by-relation' }) },
  { id: 'groups', scene: (reader) => sceneFor(reader, { colour: 'community', layout: 'by-community' }) },
  { id: 'groups-on-the-map', scene: (reader) => sceneFor(reader, { colour: 'community' }) },
  { id: 'every-rule', scene: (reader) => sceneFor(reader, { colour: 'community', layout: 'matrix' }) },
  { id: 'between-groups', scene: (reader) => sceneFor(reader, { colour: 'relation', layout: 'by-community' }) },
  { id: 'over-time', scene: (reader) => sceneFor(reader, { colour: 'plain', layout: 'by-year' }) },
  { id: EXPLORER, scene: (reader) => sceneFor(reader, { colour: 'community', layout: 'by-community' }) },
];
