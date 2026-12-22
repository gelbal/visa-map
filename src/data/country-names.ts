// ABOUTME: Country names as they read inside a sentence: "the United States", but "Türkiye".
// ABOUTME: Labels and lists use the plain name from countries.json instead.
import type { Country, Iso3 } from './contract.ts';

const WITH_ARTICLE = new Set<Iso3>([
  'ARE', 'BHS', 'CAF', 'COD', 'COM', 'DOM', 'GBR', 'GMB', 'MDV', 'MHL', 'NLD', 'PHL', 'SLB', 'USA',
]);

export function nameInText({ iso3, name }: Country): string {
  return WITH_ARTICLE.has(iso3) ? `the ${name}` : name;
}

export const capitalised = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
