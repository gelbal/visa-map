// ABOUTME: Tests that every choice in the explorer leads to a picture that the data supports.
// ABOUTME: Walks through all combinations of arrangement and colour, and all starting points.
import { describe, expect, it } from 'vitest';
import { Dataset } from '../../src/data/dataset.ts';
import {
  arrangedAs, arrangements, chooseArrangement, chooseColour, chooseYear, colourNames, startingPoints, usesDirection, type Arranged,
} from '../../src/scene/choices.ts';
import { sceneFor, type Colour } from '../../src/scene/scene.ts';
import { settle } from '../../src/scene/support.ts';
import { communities, countries, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const choices = Object.keys(arrangements) as Arranged[];
const colours = Object.keys(colourNames) as Colour[];

describe('choices', () => {
  it('always show what was asked for', () => {
    for (const colour of colours) {
      const first = sceneFor('TUR', chooseColour(sceneFor('TUR'), colour, data));
      expect(settle(first, data)).toMatchObject({ colour });
      for (const choice of choices) {
        const second = sceneFor('TUR', { ...first, ...chooseArrangement(first, choice) });
        const settled = settle(second, data);
        expect(settled).toEqual(second);
        const expected = choice === 'lanes' && ['openness', 'admission'].includes(colour) ? 'by-doors' : choice === 'lanes' && colour.startsWith('community') ? 'by-community' : choice;
        expect(arrangedAs(settled), `${colour} as ${choice}`).toBe(expected);
        for (const next of colours) {
          const third = sceneFor('TUR', { ...second, ...chooseColour(second, next, data) });
          expect(settle(third, data).colour, `${colour}, ${choice}, ${next}`).toBe(next);
        }
      }
    }
  });

  it('keep who is let in on the bars, and count the doors of the passports there', () => {
    const togo = sceneFor('TUR', { subject: 'TGO', layout: 'by-doors', colour: 'admission' });
    for (const choice of ['by-doors', 'by-people'] as const) expect(chooseArrangement(togo, choice)).toMatchObject({ layout: choice, colour: 'admission' });
    expect(chooseArrangement(togo, 'by-balance').colour).toBe('openness');
    const ranking = sceneFor('TUR', { layout: 'by-doors', direction: 'in' });
    expect(chooseColour(ranking, 'admission', data)).toEqual({ layout: 'by-doors', colour: 'admission', direction: 'out' });
    expect(usesDirection(togo)).toBe(false);
  });

  it('compare the reader with whoever they were looking at', () => {
    const kenya = sceneFor('TUR', { subject: 'KEN', colour: 'access' });
    expect(chooseColour(kenya, 'comparison', data)).toMatchObject({ colour: 'comparison', other: 'TUR' });
    expect(chooseColour(sceneFor('TUR'), 'comparison', data).other).toBe('ARE');
  });

  it('keep the countries in no group in the light when the year changes', () => {
    const point = startingPoints.find(({ label }) => label === 'In no group')!;
    const now = sceneFor('TUR', point.scene('TUR', data));
    const before = { ...now, ...chooseYear(now, '2024', data) };
    expect(before.snapshot).toBe('2024');
    expect(before.spotlight).toEqual(data.communities('2024')!.ungrouped);
    expect({ ...before, ...chooseYear(before, meta.latestSnapshot, data) }).toEqual(now);
    expect(chooseYear({ ...now, spotlight: ['MLT'] }, '2024', data).spotlight).toEqual(['MLT']);
  });

  it.each(startingPoints)('"$label" opens a complete view', ({ scene }) => {
    const view = sceneFor('TUR', scene('TUR', data));
    expect(settle(view, data)).toEqual(view);
    expect(view.reader).toBe('TUR');
  });
});
