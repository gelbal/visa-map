// ABOUTME: Finds passports by name, other common names or ISO code, best match first.
// ABOUTME: Ignores case, accents and punctuation, so "cote d'ivoire" finds Côte d'Ivoire.
import type { Country } from '../data/contract.ts';
import { aliases } from './aliases.ts';

export function searchPassports(countries: Country[], text: string): Country[] {
  // The sentences write "the Netherlands", and the list writes "Netherlands".
  const wanted = simplify(text).replace(/^the (?=.)/, '');
  const byName = countries.toSorted((a, b) => alphabet.compare(a.name, b.name));
  if (wanted === '') return byName;
  return byName
    .map((country) => ({ country, rank: rankOf(country, wanted) }))
    .filter(({ rank }) => rank < NO_MATCH)
    .sort((a, b) => a.rank - b.rank)
    .map(({ country }) => country);
}

const alphabet = new Intl.Collator('en');
const NO_MATCH = 4;

/** 0 is an exact name or code, then: a name that starts with the text, a word that does, a name that contains it. */
function rankOf(country: Country, wanted: string): number {
  const names = [country.name, ...(aliases[country.iso3] ?? [])].map(simplify);
  const codes = [country.iso2, country.iso3].map(simplify);
  if ([...names, ...codes].includes(wanted)) return 0;
  if (names.some((name) => name.startsWith(wanted))) return 1;
  if (names.some((name) => name.includes(` ${wanted}`))) return 2;
  if (wanted.length > 2 && names.some((name) => name.includes(wanted))) return 3;
  return NO_MATCH;
}

function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/ı/g, 'i')
    .replace(/\./g, '')
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim()
    .toLowerCase();
}
