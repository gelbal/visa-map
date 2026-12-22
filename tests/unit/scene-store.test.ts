// ABOUTME: Tests that the scene depends only on the current step, the reader and an optional detour.
// ABOUTME: Covers the 2014 failure where a step looked different depending on what came before it.
import { describe, expect, it } from 'vitest';
import { startingPoints } from '../../src/scene/choices.ts';
import { baseScene, sceneFor } from '../../src/scene/scene.ts';
import { SceneStore } from '../../src/scene/store.svelte.ts';
import type { Step } from '../../src/scene/steps.ts';
import { Dataset } from '../../src/data/dataset.ts';
import { communities, countries, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });

const steps: Step[] = [
  { id: 'openness', scene: (reader) => sceneFor(reader) },
  { id: 'afghanistan', scene: (reader) => sceneFor(reader, { subject: 'AFG', colour: 'access', focus: 'middle-east' }) },
  { id: 'queues', scene: (reader) => sceneFor(reader, { colour: 'access', layout: 'by-access' }) },
  { id: 'communities', scene: (reader) => sceneFor(reader, { colour: 'community', layout: 'by-community' }) },
  { id: 'comparison', scene: (reader, _, other = 'AFG') => sceneFor(reader, { colour: 'comparison', other }) },
  { id: 'explore', scene: (reader) => sceneFor(reader, { layout: 'tiles' }) },
];
const ids = steps.map((step) => step.id);

function sceneOnArrival(id: string) {
  const store = new SceneStore(steps, data, { step: id, reader: 'TUR', detour: null, compared: null });
  return store.scene;
}

describe('SceneStore', () => {
  it('starts on the first step', () => {
    const store = new SceneStore(steps, data, { step: null, reader: null, detour: null, compared: null });
    expect(store.scene).toEqual(baseScene);
    expect(store.isDetour).toBe(false);
  });

  it('shows the same scene for a step whichever way the reader got there', () => {
    for (const from of ids) {
      for (const via of ids) {
        for (const to of ids) {
          const store = new SceneStore(steps, data, { step: from, reader: 'TUR', detour: null, compared: null });
          store.explore({ layout: 'tiles', colour: 'relation', direction: 'in', focus: 'europe', spotlight: ['FRA'] });
          store.goToStep(via);
          store.explore({ snapshot: '2018' });
          store.goToStep(to);
          if (via !== to) expect(store.scene, `${from} > ${via} > ${to}`).toEqual(sceneOnArrival(to));
        }
      }
    }
  });

  it('keeps a detour while the reader stays on the same step', () => {
    const store = new SceneStore(steps, data, { step: 'openness', reader: null, detour: null, compared: null });
    store.explore({ layout: 'tiles' });
    store.goToStep('openness');
    expect(store.scene.layout).toBe('tiles');
    expect(store.isDetour).toBe(true);
  });

  it('carries the chosen passport through the story without leaving it', () => {
    const store = new SceneStore(steps, data, { step: 'openness', reader: null, detour: null, compared: null });
    store.choosePassport('BRA');
    expect(store.isDetour).toBe(false);
    expect(store.scene).toMatchObject({ reader: 'BRA', subject: 'BRA' });
    store.goToStep('afghanistan');
    expect(store.scene).toMatchObject({ reader: 'BRA', subject: 'AFG' });
    store.goToStep('queues');
    expect(store.scene).toMatchObject({ reader: 'BRA', subject: 'BRA' });
  });

  it('follows the default passport without pretending the reader chose it', () => {
    const store = new SceneStore(steps, data, { step: 'queues', reader: null, detour: null, compared: null });
    expect(store.scene).toMatchObject({ reader: 'TUR', subject: 'TUR', layout: 'by-access' });
    expect(store.place.reader).toBeNull();
  });

  it.each(startingPoints)('keeps the reader’s passport when they open "$label"', ({ scene }) => {
    const store = new SceneStore(steps, data, { step: 'explore', reader: 'KEN', detour: null, compared: null });
    store.explore(scene('KEN', data));
    expect(store.scene).toMatchObject({ reader: 'KEN', subject: 'KEN' });
  });

  it('keeps the reader’s passport when they start over', () => {
    const store = new SceneStore(steps, data, { step: 'explore', reader: 'KEN', detour: null, compared: null });
    store.explore({ ...baseScene, subject: 'KEN' });
    expect(store.scene).toMatchObject({ reader: 'KEN', subject: 'KEN' });
  });

  it('keeps the reader when they look at another country', () => {
    const store = new SceneStore(steps, data, { step: 'openness', reader: 'BRA', detour: null, compared: null });
    store.explore({ subject: 'JPN', colour: 'access' });
    expect(store.scene).toMatchObject({ reader: 'BRA', subject: 'JPN' });
    store.choosePassport('FRA');
    expect(store.scene).toMatchObject({ reader: 'FRA', subject: 'JPN' });
    store.goToStep('queues');
    expect(store.scene).toMatchObject({ reader: 'FRA', subject: 'FRA' });
  });

  it('moves a detour about the reader along with a passport change', () => {
    const store = new SceneStore(steps, data, { step: 'openness', reader: 'BRA', detour: null, compared: null });
    store.explore({ colour: 'access' });
    store.choosePassport('FRA');
    expect(store.scene).toMatchObject({ reader: 'FRA', subject: 'FRA', colour: 'access' });
    store.choosePassport(null);
    expect(store.scene).toMatchObject({ reader: 'TUR', subject: 'TUR', colour: 'access' });
  });

  it('knows when the reader has moved on to the notes, and keeps the picture they left', () => {
    const store = new SceneStore(steps, data, { step: 'explore', reader: null, detour: null, compared: null });
    store.explore({ layout: 'by-doors' });
    store.goToStep(null);
    expect(store.isPastStory).toBe(true);
    expect(store.scene.layout).toBe('by-doors');
    store.goToStep('explore');
    expect(store.isPastStory).toBe(false);
    expect(store.scene.layout).toBe('by-doors');
  });

  it('comes back to an earlier place with everything in it', () => {
    const store = new SceneStore(steps, data, { step: 'explore', reader: 'KEN', detour: null, compared: null });
    store.explore({ layout: 'by-doors' });
    const { place } = store;
    store.goToStep('queues');
    store.choosePassport('FRA');
    store.goTo(place);
    expect(store.place).toEqual(place);
    store.goTo({ step: null, reader: null, detour: null, compared: null });
    expect(store.scene).toEqual(baseScene);
  });

  it('compares with the country the reader picks, and remembers it through the story', () => {
    const store = new SceneStore(steps, data, { step: 'comparison', reader: 'BRA', detour: null, compared: null });
    expect(store.other).toBe('AFG');
    store.compareWith('JPN');
    expect(store.isDetour).toBe(false);
    expect(store.scene).toMatchObject({ reader: 'BRA', subject: 'BRA', other: 'JPN' });
    store.goToStep('queues');
    expect(store.scene.other).toBeNull();
    store.goToStep('comparison');
    expect(store.scene.other).toBe('JPN');
    expect(store.place.compared).toBe('JPN');
    store.compareWith(null);
    expect(store.scene.other).toBe('AFG');
    store.goTo({ step: 'comparison', reader: 'BRA', detour: null, compared: 'KEN' });
    expect(store.scene.other).toBe('KEN');
  });

  it('never compares a passport with itself', () => {
    const store = new SceneStore(steps, data, { step: 'comparison', reader: 'BRA', detour: null, compared: 'JPN' });
    store.choosePassport('JPN');
    expect(store.scene).toMatchObject({ reader: 'JPN', other: 'AFG' });
    store.choosePassport('AFG');
    store.compareWith(null);
    expect(store.scene).toMatchObject({ reader: 'AFG', other: 'ARE' });
    store.choosePassport(null);
    store.compareWith('TUR');
    expect(store.scene).toMatchObject({ reader: 'TUR', other: 'AFG' });
  });

  it('shares the view on screen, not one the data cannot show', () => {
    const store = new SceneStore(steps, data, {
      step: 'explore', reader: 'DEU', compared: null, detour: sceneFor('DEU', { layout: 'by-community', colour: 'community', snapshot: '2014' }),
    });
    expect(store.place.detour).toEqual(store.scene);
    expect(store.place.detour!.snapshot).toBe('latest');
  });

  it('rejects a step that does not exist', () => {
    const store = new SceneStore(steps, data, { step: null, reader: null, detour: null, compared: null });
    expect(() => store.goToStep('nowhere')).toThrow('nowhere');
  });

  it('takes the view on screen into the explorer, and back to where the reader left', () => {
    const store = new SceneStore(steps, data, { step: 'queues', reader: 'BRA', detour: null, compared: null });
    const view = store.scene;
    store.enterExplorer('explore');
    expect(store.step).toBe('explore');
    expect(store.scene).toEqual(view);
    expect(store.cameFrom).toBe('queues');

    store.goTo({ step: 'explore', reader: null, detour: null, compared: null, cameFrom: 'openness' });
    expect(store.cameFrom).toBe('openness');
    store.goTo({ step: 'explore', reader: null, detour: null, compared: null });
    expect(store.cameFrom).toBeNull();
  });
});
