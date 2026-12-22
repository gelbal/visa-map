// ABOUTME: Splits a sentence at the countries that the reader can change in place.
// ABOUTME: Until then a sentence carries a slot instead of the name, so it stays plain text that a test can read.
import type { Country } from './contract.ts';
import { articleOf, capitalised } from './country-names.ts';

export const READER = '{reader}';
export const OTHER = '{other}';

/** Whose country a slot holds: the reader's own, or the one they compare it with. */
export type Who = 'reader' | 'other';
export interface Slot {
  who: Who;
  country: Country;
}
export type SlotCountries = { reader: Country; other?: Country };

const whoIn: Record<string, Who> = { [READER]: 'reader', [OTHER]: 'other' };

/** Text and countries in their order. Each country can be changed where it comes first, and is plain text after that. */
export function partsOf(sentence: string, countries: SlotCountries): (string | Slot)[] {
  const parts: (string | Slot)[] = [];
  const offered = new Set<Who>();
  let text = '';
  for (const piece of sentence.split(/(\{\w+\})/)) {
    const who = whoIn[piece];
    if (!who) {
      text += piece;
      continue;
    }
    const country = countries[who];
    if (!country) throw new Error(`The sentence "${sentence}" has a place for the ${who} country, and there is none`);
    const article = articleOf(country);
    text += /(^|[.?!] )$/.test(text) ? capitalised(article) : article;
    if (offered.has(who)) {
      text += country.name;
      continue;
    }
    offered.add(who);
    if (text) parts.push(text);
    parts.push({ who, country });
    text = '';
  }
  if (text) parts.push(text);
  return parts;
}
