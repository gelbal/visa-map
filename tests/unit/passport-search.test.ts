// ABOUTME: Tests finding a passport by name, other common names and ISO code.
// ABOUTME: Runs against the real country list.
import { describe, expect, it } from 'vitest';
import { nameInText } from '../../src/data/country-names.ts';
import { aliases } from '../../src/passport/aliases.ts';
import { searchPassports } from '../../src/passport/search.ts';
import { countries } from './real-data.ts';

const find = (text: string) => searchPassports(countries, text).map((country) => country.iso3);

describe('searchPassports', () => {
  it.each([
    ['Turkey', 'TUR'], ['türkiye', 'TUR'], ['Turkiye', 'TUR'],
    ['UK', 'GBR'], ['Britain', 'GBR'], ['England', 'GBR'],
    ['USA', 'USA'], ['America', 'USA'],
    ['Ivory Coast', 'CIV'], ["Côte d'Ivoire", 'CIV'], ['cote d’ivoire', 'CIV'],
    ['Holland', 'NLD'], ['Burma', 'MMR'], ['Swaziland', 'SWZ'], ['Czech Republic', 'CZE'],
    ['UAE', 'ARE'], ['DRC', 'COD'], ['Cape Verde', 'CPV'], ['East Timor', 'TLS'], ['Macedonia', 'MKD'],
    ['de', 'DEU'], ['DEU', 'DEU'], ['jp', 'JPN'], ['U.K.', 'GBR'], ['u.s.', 'USA'], ['turkıye', 'TUR'],
  ])('finds %s first', (text, iso3) => {
    expect(find(text)[0]).toBe(iso3);
  });

  it('finds every country by its name as the sentences write it', () => {
    for (const country of countries) expect(find(nameInText(country))[0], country.name).toBe(country.iso3);
  });

  it('ranks names that start with the text above names that contain it', () => {
    const results = find('ma');
    expect(results.indexOf('MLT')).toBeLessThan(results.indexOf('DEU') === -1 ? Infinity : results.indexOf('DEU'));
    expect(find('guinea').slice(0, 2)).toContain('GIN');
    expect(find('guinea')).toEqual(expect.arrayContaining(['GIN', 'GNB', 'GNQ', 'PNG']));
  });

  it('lists every passport for an empty search', () => {
    expect(find('  ')).toHaveLength(countries.length);
  });

  it('lists passports by name, not by code', () => {
    const names = searchPassports(countries, '').map(({ name }) => name);
    expect(names).toEqual(names.toSorted(new Intl.Collator('en').compare));
    expect(find('united')).toEqual(['ARE', 'GBR', 'USA']);
  });

  it('finds nothing for nonsense', () => {
    expect(find('zzzz')).toEqual([]);
  });

  it('only has aliases for passports in the data', () => {
    const known = new Set(countries.map((country) => country.iso3));
    expect(Object.keys(aliases).filter((iso3) => !known.has(iso3))).toEqual([]);
  });
});
