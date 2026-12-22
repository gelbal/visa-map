// ABOUTME: Tests how a sentence is split at the countries that the reader can change in place.
// ABOUTME: The words around a slot must read as if the name had been typed there.
import { describe, expect, it } from 'vitest';
import { OTHER, partsOf, READER } from '../../src/data/slots.ts';
import { countries } from './real-data.ts';

const country = (iso3: string) => countries.find((candidate) => candidate.iso3 === iso3)!;
const [NLD, TUR, USA] = ['NLD', 'TUR', 'USA'].map(country);

describe('partsOf', () => {
  it('leaves a sentence without a slot whole', () => {
    expect(partsOf('Now count both ways.', { reader: TUR })).toEqual(['Now count both ways.']);
  });

  it('puts the country where the slot is, and keeps its article in the text', () => {
    expect(partsOf(`A passport from ${READER} opens 158 doors.`, { reader: NLD })).toEqual([
      'A passport from the ', { who: 'reader', country: NLD }, ' opens 158 doors.',
    ]);
  });

  it('starts a sentence with a capital, also in the middle of a paragraph', () => {
    expect(partsOf(`${READER} is number 5.`, { reader: NLD })).toEqual(['The ', { who: 'reader', country: NLD }, ' is number 5.']);
    expect(partsOf(`Each bar is a passport. ${READER} is number 5.`, { reader: NLD })[0]).toBe('Each bar is a passport. The ');
    expect(partsOf(`${READER} is number 86.`, { reader: TUR })).toEqual([{ who: 'reader', country: TUR }, ' is number 86.']);
  });

  it('offers each country once, and writes it as plain text after that', () => {
    const parts = partsOf(`From ${READER} to ${OTHER}. ${READER} lets in ${OTHER}.`, { reader: NLD, other: USA });
    expect(parts).toEqual([
      'From the ', { who: 'reader', country: NLD }, ' to the ', { who: 'other', country: USA }, '. The Netherlands lets in the United States.',
    ]);
  });

  it('does not accept a slot for a country that is not there', () => {
    expect(() => partsOf(`From ${OTHER}`, { reader: TUR })).toThrow('other');
  });
});
