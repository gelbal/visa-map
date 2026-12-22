// ABOUTME: Tests which countries are named in each scene. Nobody types these lists: the data decides.
// ABOUTME: The names must agree with the findings that the story quotes.
import { describe, expect, it } from 'vitest';
import { Dataset } from '../../src/data/dataset.ts';
import { sceneFor, type Scene } from '../../src/scene/scene.ts';
import { namedIn, SMALL_PLACE } from '../../src/scene/names.ts';
import { keptDoors } from '../../src/scene/examples.ts';
import { steps } from '../../src/scene/steps.ts';
import { communities, countries, findings, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const names = (change: Partial<Scene>, reader = 'TUR') => namedIn(sceneFor(reader, change), data);
const first = (id: string) => (findings[id].detail as { ranking: { iso3: string }[] }).ranking[0].iso3;

describe('the scatter of both directions', () => {
  it('names every country that the words beside it mention', () => {
    for (const reader of ['NLD', 'KEN', 'TUR']) {
      expect(namedIn(sceneFor(reader, { layout: 'by-balance' }), data)).toEqual(expect.arrayContaining(['BDI', 'TUV', 'WSM', 'KEN', 'AFG', 'PRK', 'TKM']));
    }
  });
});

describe('namedIn', () => {
  it('always starts with the reader, and never names anyone twice', () => {
    for (const layout of ['map', 'tiles', 'by-doors', 'by-people', 'by-balance', 'by-year'] as const) {
      const list = names({ layout }, 'CHN');
      expect(list[0]).toBe('CHN');
      expect(new Set(list).size).toBe(list.length);
    }
  });

  it('names both ends of the ranking', () => {
    expect(names({ layout: 'by-doors' })).toEqual(expect.arrayContaining([first('top-passport'), 'AFG']));
  });

  it('names the countries most people live in where width means people', () => {
    expect(names({ layout: 'by-people' })).toEqual(expect.arrayContaining(['IND', 'CHN', 'USA', 'PAK', 'NGA']));
  });

  it('names the countries furthest from the diagonal', () => {
    expect(names({ layout: 'by-balance' })).toEqual(
      expect.arrayContaining([first('admits-many-opens-few'), first('opens-many-admits-few')]),
    );
  });

  it('names the biggest gain, the biggest loss and the passport that opens the most doors', () => {
    expect(names({ layout: 'by-year' })).toEqual(['TUR', first('biggest-climber'), first('biggest-faller'), first('top-passport')]);
  });

  it('names a few of the open doors on the map', () => {
    const doors = names({ colour: 'access' }).slice(1);
    expect(doors.length).toBeGreaterThan(3);
    for (const iso3 of doors) expect(data.opensDoor(data.access('latest', 'TUR', iso3))).toBe(true);
  });

  it('names the countries in the spotlight, the small ones first', () => {
    const spotlight = data.openDoorsOf('latest', 'AFG');
    const list = names({ layout: 'tiles', colour: 'access', subject: 'AFG', spotlight }).slice(2);
    expect(list).toContain('TUV');
    expect(list.indexOf('TUV')).toBeLessThan(list.indexOf('IRN') >= 0 ? list.indexOf('IRN') : Infinity);
  });

  it('names only the small places that stay open on the map, and every one of them on the tiles after it', () => {
    const { below } = findings['bottom-passport-small-places'].detail as { below: number };
    const namedAt = (id: string) => namedIn(steps.find((step) => step.id === id)!.scene('TUR', data), data);
    const kept = keptDoors('TUR', data);
    expect(SMALL_PLACE).toBe(below);
    expect(namedAt('afghanistan-map').slice(0, 2)).toEqual(['TUR', 'AFG']);
    expect(namedAt('afghanistan-map').slice(2).toSorted()).toEqual(kept.filter((iso3) => data.country(iso3).population < below).toSorted());
    expect(namedAt('afghanistan-tiles').slice(2).toSorted()).toEqual(kept.toSorted());
  });

  it('does not try to name a hundred places when two strong passports are compared', () => {
    expect(names({ layout: 'tiles', colour: 'comparison', subject: 'DEU', other: 'JPN' })).toEqual(['TUR', 'DEU', 'JPN']);
  });
});
