// ABOUTME: Tests that every claim the story makes about named countries is true in the current data.
// ABOUTME: If the data moves on, these tests say which sentence has to change.
import { describe, expect, it } from 'vitest';
import { Dataset } from '../../src/data/dataset.ts';
import { steps } from '../../src/scene/steps.ts';
import { settle } from '../../src/scene/support.ts';
import { communities, countries, findings, matrices, meta, passports } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const value = (id: string) => findings[id].value as number;
const doors = (iso3: string) => data.openDoors('latest', iso3);

describe('steps', () => {
  it('follow the storyboard', () => {
    expect(steps.map(({ id }) => id)).toEqual([
      'choose', 'your-doors', 'your-queues', 'two-passports', 'passports-ranked', 'people-ranked',
      'schengen', 'ranking-flips', 'both-directions', 'two-doors', 'one-way', 'groups', 'groups-on-the-map', 'every-rule',
      'between-groups', 'over-time', 'explore',
    ]);
  });

  it.each(steps)('"$id" can be drawn as it is', ({ scene }) => {
    for (const reader of ['TUR', 'AFG', 'USA']) {
      const wanted = scene(reader, data);
      expect(settle(wanted, data)).toEqual(wanted);
    }
  });
});

describe('claims in the story', () => {
  it('Afghanistan has the shortest list', () => {
    expect(doors('AFG')).toBe(value('bottom-passport'));
    expect(data.codes.filter((iso3) => doors(iso3) <= doors('AFG'))).toEqual(['AFG']);
  });

  it('India, China, Pakistan and Nigeria are in the lower half', () => {
    for (const iso3 of ['IND', 'CHN', 'PAK', 'NGA']) expect(doors(iso3)).toBeLessThan(value('median-passport'));
    expect(value('people-below-median-passport')).toBeGreaterThan(50);
    expect(value('typical-person-passport')).toBeLessThan(value('median-passport'));
  });

  it('most of the places that admit the most passports have a passport in the lower half', () => {
    expect(value('open-hosts-below-median')).toBeGreaterThan(50);
    for (const iso3 of ['BDI', 'DJI', 'KEN']) expect(data.welcome('latest', iso3)).toBe(value('most-open-destination'));
    expect(data.codes.filter((iso3) => data.welcome('latest', iso3) === 0)).toEqual(['AFG', 'PRK', 'TKM']);
  });

  it('one-way doors are the rule between groups and the exception inside them', () => {
    expect(value('one-way-share-between')).toBeGreaterThan(50);
    expect(value('one-way-share-inside')).toBeLessThan(50);
    expect(value('one-way-favours-largest-group')).toBeGreaterThan(50);
  });

  it('Kosovo gained and Vanuatu lost', () => {
    const change = (iso3: string) => passports.passports[iso3].noVisa.at(-1)! - passports.passports[iso3].noVisa[0];
    expect(change('XKX')).toBe(value('biggest-climber'));
    expect(change('VUT')).toBe(value('biggest-faller'));
  });

  it('Türkiye and Montenegro no longer let each other in', () => {
    expect(data.relation('2026-02', 'TUR', 'MNE')).toBe('both');
    expect(data.relation('latest', 'TUR', 'MNE')).toBe('neither');
  });
});
