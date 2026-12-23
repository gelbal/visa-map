// ABOUTME: Tests the scene model: complete scenes, settling impossible ones and the URL round trip.
// ABOUTME: Pure functions only, so every case is a plain value in and a plain value out.
import { describe, expect, it } from 'vitest';
import { Dataset } from '../../src/data/dataset.ts';
import { baseScene, sceneFor, type Scene } from '../../src/scene/scene.ts';
import { EXPLORER } from '../../src/scene/steps.ts';
import { canShow, settle } from '../../src/scene/support.ts';
import { readUrl, writeUrl } from '../../src/scene/url.ts';
import { communities, countries, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });

describe('sceneFor', () => {
  it('is about the reader unless it says otherwise', () => {
    expect(sceneFor('BRA')).toEqual({ ...baseScene, reader: 'BRA', subject: 'BRA' });
    expect(sceneFor('BRA', { subject: 'AFG', colour: 'access' })).toMatchObject({ reader: 'BRA', subject: 'AFG' });
  });

  it('follows Türkiye until the reader chooses', () => {
    expect(baseScene).toMatchObject({ reader: 'TUR', subject: 'TUR' });
  });
});

describe('settle', () => {
  const settled = (change: Partial<Scene>) => settle(sceneFor('TUR', change), data);

  it('leaves a possible scene alone', () => {
    const scene = sceneFor('TUR', { colour: 'access', layout: 'by-access', snapshot: '2018' });
    expect(settle(scene, data)).toEqual(scene);
  });

  it('only zooms into a region on the map', () => {
    expect(settled({ layout: 'tiles', focus: 'europe' }).focus).toBe('world');
    expect(settled({ layout: 'map', focus: 'europe' }).focus).toBe('europe');
  });

  it('compares only when there are two different passports', () => {
    expect(settled({ layout: 'by-comparison', colour: 'comparison' })).toMatchObject({ layout: 'by-access', colour: 'access' });
    expect(settled({ layout: 'tiles', colour: 'comparison', other: 'TUR' })).toMatchObject({ colour: 'access', other: null });
    expect(settled({ layout: 'by-comparison', colour: 'comparison', other: 'DEU' })).toMatchObject({ colour: 'comparison', other: 'DEU' });
  });

  it('shows the latest rules when a view cannot support the year', () => {
    expect(settled({ layout: 'by-doors', snapshot: '2018' }).snapshot).toBe('latest');
    expect(settled({ layout: 'matrix', snapshot: '2021' }).snapshot).toBe('latest');
    expect(settled({ layout: 'by-year', snapshot: '2021' }).snapshot).toBe('latest');
    expect(settled({ layout: 'by-doors', snapshot: '2021' }).snapshot).toBe('2021');
    expect(settled({ snapshot: 'no-such-year' }).snapshot).toBe('latest');
  });

  it('asks who is let in from the side of the country, also in a link that asks for the other direction', () => {
    expect(settled({ subject: 'TGO', layout: 'by-doors', colour: 'admission', direction: 'in' }).direction).toBe('out');
  });
});

describe('canShow', () => {
  const missing = (change: Partial<Scene>) =>
    meta.snapshots.filter(({ id }) => !canShow(sceneFor('TUR', change), id, data)).map(({ id }) => id);

  it('counts doors only in years that count them the same way', () => {
    for (const layout of ['by-doors', 'by-people', 'by-balance'] as const) {
      expect(missing({ layout })).toEqual(['2018', '2019', '2020']);
    }
    expect(missing({ layout: 'tiles', colour: 'openness' })).toEqual(['2018', '2019', '2020']);
  });

  it('shows the rules of one passport in every year', () => {
    expect(missing({ layout: 'by-access', colour: 'access' })).toEqual([]);
  });

  it('has no groups while the pandemic hides them', () => {
    expect(missing({ layout: 'by-community', colour: 'community' })).toEqual(['2020-11', '2021', '2022']);
  });

  it('compares open doors only in years that say which doors are open', () => {
    const unclear = ['2018', '2019', '2020'];
    expect(missing({ layout: 'matrix', colour: 'community' })).toEqual([...unclear, '2020-11', '2021', '2022']);
    expect(missing({ layout: 'tiles', colour: 'relation' })).toEqual(unclear);
    expect(missing({ layout: 'by-relation', colour: 'relation' })).toEqual(unclear);
    expect(missing({ layout: 'map', colour: 'comparison', other: 'KEN' })).toEqual(unclear);
  });

  it('has no single year for the picture of all years', () => {
    expect(missing({ layout: 'by-year', colour: 'plain' })).toEqual(meta.snapshots.map(({ id }) => id));
  });
});

describe('url', () => {
  const page = 'https://example.org/visa-map/';
  const stepIds = ['openness', 'queues', EXPLORER];
  const isPassport = (iso3: string) => ['AFG', 'DMA', 'FRA', 'HTI', 'TUR'].includes(iso3);

  it('is clean at the start of the story', () => {
    expect(writeUrl(page, { step: null, reader: null, detour: null, compared: null })).toBe(page);
  });

  it('keeps the story step in the hash and the passport in the query', () => {
    const url = writeUrl(page, { step: 'queues', reader: 'TUR', detour: null, compared: null });
    expect(url).toBe(`${page}?passport=TUR#queues`);
    expect(readUrl(url, ['openness', 'queues'], isPassport)).toEqual({ step: 'queues', reader: 'TUR', detour: null, compared: null });
  });

  it('round-trips a scene the reader built about another country', () => {
    const detour: Scene = {
      layout: 'by-relation',
      colour: 'relation',
      reader: 'FRA',
      subject: 'AFG',
      other: 'DMA',
      direction: 'in',
      snapshot: '2018',
      focus: 'middle-east',
      spotlight: ['HTI', 'DMA'],
    };
    const place = { step: EXPLORER, reader: 'FRA', detour, compared: null };
    const url = writeUrl(page, place);
    expect(url).toContain('passport=FRA');
    expect(url).toContain('country=AFG');
    expect(readUrl(url, stepIds, isPassport)).toEqual(place);
  });

  it('round-trips a detour of a reader who has not chosen a passport', () => {
    const place = { step: EXPLORER, reader: null, detour: { ...baseScene, layout: 'tiles' } as Scene, compared: null };
    const url = writeUrl(page, place);
    expect(url).toBe(`${page}?layout=tiles#${EXPLORER}`);
    expect(readUrl(url, stepIds, isPassport)).toEqual(place);
  });

  it('opens a story step with its own picture, also from a link that was followed out of the explorer', () => {
    const url = `${page}?passport=FRA&layout=by-doors&with=AFG#queues`;
    expect(readUrl(url, stepIds, isPassport)).toEqual({ step: 'queues', reader: 'FRA', detour: null, compared: null });
    expect(readUrl(url.replace('#queues', '#top'), stepIds, isPassport)).toEqual({ step: null, reader: 'FRA', detour: null, compared: null });
  });

  it('keeps the country the reader compares with, on every step', () => {
    for (const step of ['queues', EXPLORER]) {
      const place = { step, reader: 'FRA', detour: null, compared: 'HTI' };
      const url = writeUrl(page, place);
      expect(url).toBe(`${page}?passport=FRA&compare=HTI#${step}`);
      expect(readUrl(url, stepIds, isPassport)).toEqual(place);
    }
    expect(readUrl(`${page}?compare=nowhere#queues`, stepIds, isPassport).compared).toBeNull();
  });

  it('reads a passport in small letters', () => {
    expect(readUrl(`${page}?passport=tur`, stepIds, isPassport).reader).toBe('TUR');
  });

  it('keeps other query parameters and replaces its own', () => {
    const url = writeUrl(`${page}?ref=mail&layout=tiles`, { step: null, reader: 'FRA', detour: null, compared: null });
    expect(url).toBe(`${page}?ref=mail&passport=FRA`);
  });

  it('ignores values it does not know', () => {
    const url = `${page}?passport=france&layout=spiral&colour=pink#nowhere`;
    expect(readUrl(url, ['openness'], isPassport)).toEqual({ step: null, reader: null, detour: null, compared: null });
    const partly = readUrl(`${page}?layout=tiles&colour=pink&focus=toString&spotlight=FRA.x#${EXPLORER}`, stepIds, isPassport);
    expect(partly.detour).toEqual({ ...baseScene, layout: 'tiles', spotlight: ['FRA'] });
  });
});
