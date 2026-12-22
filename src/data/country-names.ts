// ABOUTME: Country names as they read inside a sentence: "the United States", but "Türkiye".
// ABOUTME: Labels and lists use the plain name from countries.json instead.
import type { Country, Iso3 } from './contract.ts';

const WITH_ARTICLE = new Set<Iso3>([
  'ARE', 'BHS', 'CAF', 'COD', 'COM', 'DOM', 'GBR', 'GMB', 'MDV', 'MHL', 'NLD', 'PHL', 'SLB', 'USA',
]);

/** What comes before the name inside a sentence, with its space. */
export const articleOf = ({ iso3 }: Country) => (WITH_ARTICLE.has(iso3) ? 'the ' : '');

export const nameInText = (country: Country) => `${articleOf(country)}${country.name}`;

export const capitalised = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
