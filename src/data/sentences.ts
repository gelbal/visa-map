// ABOUTME: Sentences about the reader's own passport, with a version for every count that can be zero.
// ABOUTME: Numbers come from passports.json; names of countries arrive ready for use in a sentence.
import type { AccessCode, Iso3, PassportCounts, Passports } from './contract.ts';
import { capitalised, nameInText } from './country-names.ts';
import { LEAST_CONFIDENCE, type Dataset, type Relation } from './dataset.ts';
import { plural } from './facts.ts';
import { inFull, type StoryFacts } from './story-facts.ts';
import { doorExamples, type DoorExample } from '../scene/examples.ts';
import { MOST_LISTED, MOST_SHARED, SMALL_PLACE } from '../scene/names.ts';
import { LATEST, type Direction } from '../scene/scene.ts';

const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** Running text spells the numbers up to nine. Measured values that stand side by side stay in digits. */
export const inWords = (count: number) => NUMBERS[count] ?? String(count);

/** Out of ten runs of the method: how many keep a country in its group, at the least, and how many the rest are. */
export const RUNS_IN_GROUP = inWords(Math.round(LEAST_CONFIDENCE * 10));
export const RUNS_ELSEWHERE = inWords(Math.round((1 - LEAST_CONFIDENCE) * 10));

/** Names in the order of the alphabet, as a list inside a sentence. */
export function listOf(codes: Iso3[], data: Dataset): string {
  const countries = codes.map((iso3) => data.country(iso3)).sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return new Intl.ListFormat('en-GB').format(countries.map(nameInText));
}

/** Passports with the same count share a rank. */
export function rankSentence(name: string, iso3: Iso3, { passports }: Passports): string {
  const { rank, rankSharedWith, out } = passports[iso3];
  const total = Object.keys(passports).length;
  return `${capitalised(name)} is ${rankSharedWith > 0 ? 'joint number' : 'number'} ${rank} of ${total}, with ${out}.`;
}

const refusals = (iso3: Iso3, data: Dataset) => data.queues(LATEST, iso3).find(({ code }) => code === 'N')?.members.length ?? 0;

export function closedDoors(iso3: Iso3, data: Dataset): string {
  const closed = data.codes.length - 1 - data.openDoors(LATEST, iso3);
  const refusing = refusals(iso3, data);
  const refused = refusing === 0 ? '' : `, and ${inWords(refusing)} ${refusing === 1 ? 'refuses' : 'refuse'} entry`;
  return `The other ${plural(closed, 'door stays', 'doors stay')} closed until the paperwork is done${refused}`;
}

/** Explains the colour of refused entry, which appears for a few passports only. */
export function refusal(iso3: Iso3, data: Dataset): string {
  const count = refusals(iso3, data);
  if (count === 0) return '';
  return count === 1 ? 'The black one refuses this passport.' : 'The black ones refuse this passport.';
}

export function relationSentences(name: string, { in: letIn, both, onlyOut, onlyIn, neither }: PassportCounts): string[] {
  const twoWay = letIn === 0
    ? `no door opens both ways, because ${name} lets in nobody without a visa arranged first.`
    : `${plural(both, 'door opens', 'doors open')} both ways.`;
  const outward = onlyOut === 0
    ? `No door opens to you only: ${name} lets in everyone who lets you in.`
    : `${onlyOut} ${onlyOut === 1 ? 'opens' : 'open'} to you and not to them.`;
  const inward = onlyIn === 0
    ? `No door opens to them only${letIn === 0 ? '' : `: everyone ${name} lets in lets you in too`}.`
    : `${onlyIn} ${onlyIn === 1 ? 'opens' : 'open'} to them and not to you.`;
  const closed = neither === 0 ? 'None is closed on both sides.' : `${neither} ${neither === 1 ? 'is' : 'are'} closed on both sides.`;
  return [`With a passport from ${name}, ${twoWay}`, outward, inward, closed];
}

/** What someone whose door is closed has to do, as the end of a sentence about them. */
function hurdle(code: AccessCode, place: string): string {
  if (code === 'N') return `are generally refused entry to ${place}`;
  return `need ${code === 'E' ? 'an e-visa' : 'a visa'} before they can enter ${place}`;
}

/** One sentence or two for each arrow in the picture of example doors. */
export function exampleSentences(iso3: Iso3, data: Dataset): string[] {
  const named = (code: Iso3) => nameInText(data.country(code));
  const examples = doorExamples(iso3, data);
  const oneWay = ({ relation, iso3: other }: DoorExample, i: number) => {
    const [guest, host] = relation === 'out' ? [iso3, other] : [other, iso3];
    const closed = `Citizens of ${named(host)} ${hurdle(data.access(LATEST, host, guest), named(guest))}.`;
    return `${capitalised(named(host))} lets in citizens of ${named(guest)}. ${closed} ${i === 0 ? 'That door is one-way.' : 'That one leads the other way.'}`;
  };
  const both = examples.find(({ relation }) => relation === 'both');
  const twoWay = both
    ? `${capitalised(named(iso3))} and ${named(both.iso3)} let each other’s citizens in. That door opens both ways, so the arrow has two heads.`
    : `${capitalised(named(iso3))} lets in nobody without a visa arranged first, so no arrow here has two heads.`;
  return [twoWay, ...examples.filter((example) => example !== both).map(oneWay)];
}

/** What changes for a reader who trades their passport for another one: what stays open, what closes and what opens. */
export function tradeWords(reader: Iso3, other: Iso3, data: Dataset): { headline: string; text: string[] } {
  const named = (iso3: Iso3) => nameInText(data.country(iso3));
  const comparison = data.comparison(LATEST, reader, other, 'out');
  const [kept, lost, gained] = (['both', 'out', 'in'] as const).map((wanted) => comparison.find(({ relation }) => relation === wanted)!.members);
  const headline = `Trade your passport for one from ${named(other)}, and ${tradeInWords(lost.length, gained.length)}`;

  const stays = `${capitalised(doorsInWords(kept.length))} ${kept.length === 1 ? 'stays' : 'stay'} open.`;
  const closing = lost.length >= gained.length
    ? listed('The door that closes is', 'The doors that close are', lost, data)
    : closingInWords(lost, data);
  const opening = gained.length >= lost.length
    ? listed('The new door is', 'The new doors are', gained, data)
    : openingInWords(gained, data);
  const changes = gained.length > lost.length ? [opening, closing] : [closing, opening];
  const isOpenBetween = [[reader, other], [other, reader]].some(([from, to]) => data.opensDoor(data.access(LATEST, from, to)));
  const uncounted = isOpenBetween ? 'The two countries themselves are not counted.' : '';
  const account = [superlative(other, data), stays, ...changes, uncounted].filter(Boolean).join(' ');

  const people = (iso3: Iso3) => data.country(iso3).population;
  const small = kept.filter((iso3) => people(iso3) < SMALL_PLACE).sort((a, b) => people(a) - people(b));
  if (kept.length > MOST_SHARED) return { headline, text: [account] };
  const places = `Of the doors that stay open, ${inWords(small.length)} lead to places with fewer than ${SMALL_PLACE / 1e6} million people, ` +
    `such as ${listOf(small.slice(0, 3), data)}.`;
  return { headline, text: [account, places] };
}

const doorsInWords = (count: number) => `${inWords(count)} ${count === 1 ? 'door' : 'doors'}`;

function tradeInWords(lost: number, gained: number): string {
  if (lost === 0 && gained === 0) return 'no door opens or closes';
  const [closes, opens] = [`${doorsInWords(lost)} ${lost === 1 ? 'closes' : 'close'}`, `${doorsInWords(gained)} ${gained === 1 ? 'opens' : 'open'}`];
  if (lost !== gained) return lost > gained ? closes : opens;
  return `${closes} while ${gained === 1 ? 'another opens' : `${inWords(gained)} others open`}`;
}

/** A sentence that names the doors the headline counts, when they are few. */
function listed(one: string, more: string, places: Iso3[], data: Dataset): string {
  if (places.length === 0 || places.length > MOST_LISTED) return '';
  return `${places.length === 1 ? one : more} ${listOf(places, data)}.`;
}

const listIfShort = (places: Iso3[], data: Dataset) => (places.length > MOST_LISTED ? '' : `: ${listOf(places, data)}`);

function openingInWords(places: Iso3[], data: Dataset): string {
  if (places.length === 0) return 'No new door opens.';
  const count = capitalised(inWords(places.length));
  return `${count} new ${places.length === 1 ? 'door opens' : 'ones open'}${listIfShort(places, data)}.`;
}

function closingInWords(places: Iso3[], data: Dataset): string {
  if (places.length === 0) return 'None of yours closes.';
  return `${capitalised(inWords(places.length))} of yours ${places.length === 1 ? 'closes' : 'close'}${listIfShort(places, data)}.`;
}

function superlative(iso3: Iso3, data: Dataset): string {
  const doors = data.openDoors(LATEST, iso3);
  const others = data.codes.filter((other) => other !== iso3).map((other) => data.openDoors(LATEST, other));
  const passport = `A passport from ${nameInText(data.country(iso3))}`;
  if (doors < Math.min(...others)) return `${passport} opens fewer doors than any other.`;
  return doors > Math.max(...others) ? `${passport} opens more doors than any other.` : '';
}

export function welcomeSentence(name: string, { out, in: letIn }: PassportCounts): string {
  const admits = letIn === 0 ? 'the country lets in nobody without a visa arranged first' : `the country lets in ${plural(letIn, 'passport')}`;
  return `A passport from ${name} opens ${out} doors, and ${admits}.`;
}

export function changeSentence(name: string, noVisa: number[]): string {
  const [first, last] = [noVisa[0], noVisa.at(-1)!];
  const Name = capitalised(name);
  if (first === last) return `${Name} started and ended at ${last}.`;
  return `${Name} went from ${first} to ${last}.`;
}

export function groupSentence(name: string, iso3: Iso3, data: Dataset): string {
  const group = data.groupOf(LATEST, iso3);
  const Name = capitalised(name);
  if (!group) return `${Name} has no two-way door without a visa, so it is in no group.`;
  const start = `${Name} is in the group we call ${group.label}`;
  return data.isBetweenGroups(LATEST, iso3)
    ? `${start}, but in at least ${RUNS_ELSEWHERE} of ten runs of the method it landed elsewhere.`
    : `${start}.`;
}

/** Whether the countries around the reader's are in the same group. The regions are those of the United Nations. */
export function neighbourSentence(name: string, iso3: Iso3, data: Dataset): string {
  const { subregion } = data.country(iso3);
  const others = data.countries.filter((country) => country.subregion === subregion && country.iso3 !== iso3);
  const own = data.groupOf(LATEST, iso3);
  const count = others.filter((other) => (own ? own.members.includes(other.iso3) : data.groupOf(LATEST, other.iso3))).length;
  const place = SUBREGIONS_WITH_ARTICLE.includes(subregion) ? `the ${subregion}` : subregion;
  const all = `${inWords(others.length)} other countries in ${place}`;

  if (!own) return `${capitalised(name)} is in no group, although ${count === others.length ? 'all' : `${inWords(count)} of the`} ${all} ${count === 1 ? 'is' : 'are'}.`;
  const groupless = others.filter((other) => !data.groupOf(LATEST, other.iso3)).length;
  const rest = groupless === 0 ? '' : `, and ${groupless === 1 ? 'one is' : `${inWords(groupless)} are`} in none`;
  const group = `in the same group as ${name}`;
  if (others.length === 1) return `The only other country in ${place} is ${count === 1 ? '' : 'not '}${group}.`;
  if (count === 0) return `None of the ${all} is ${group}${rest}.`;
  if (count === others.length) return `All ${all} are ${group}.`;
  return `Of the ${all}, ${inWords(count)} ${count === 1 ? 'is' : 'are'} ${group}${rest}.`;
}

const SUBREGIONS_WITH_ARTICLE = ['Caribbean'];

/** A headline about the reader's two-way doors, group by group, and a line about the one-way doors into the country. */
export function doorsBetweenGroups(name: string, iso3: Iso3, data: Dataset): [headline: string, text: string] {
  const others = (wanted: Relation) => data.codes.filter((other) => data.relation(LATEST, iso3, other) === wanted);
  const twoWay = others('both');
  const groups = data.communities(LATEST)!.groups.map(({ label, members }) => (
    { label, count: members.filter((member) => twoWay.includes(member)).length }
  ));
  const largest = groups.reduce((best, group) => (group.count > best.count ? group : best));
  const withDoors = groups.filter(({ count }) => count > 0).length;
  const text = unreturnedDoors(name, iso3, others('in'), data);

  if (withDoors === 0) return [`No group has a two-way door with ${name}`, text];
  if (largest.count > twoWay.length / 2) {
    const isAll = largest.count === twoWay.length;
    const share = !isAll ? 'Most' : twoWay.length === 2 ? 'Both' : `All ${inWords(twoWay.length)}`;
    const own = data.groupOf(LATEST, iso3);
    const headline = `${share} two-way doors with ${name} lead to one group: ${largest.label}`;
    if (!own || own.label === largest.label) return [headline, text];
    return [headline, `Its own group is ${own.label}: groups follow the whole pattern of links, not one country’s count. ${text}`];
  }
  if (withDoors === 1) return [`Only one group has a two-way door with ${name}: ${largest.label}`, text];
  return [`Two-way doors with ${name} are spread over ${inWords(withDoors)} groups`, text];
}

/** What opens to two passports, or who is let in by two countries, apart from the two themselves. */
export function comparisonSentence(first: Iso3, second: Iso3, snapshot: string, data: Dataset, direction: Direction = 'out'): string {
  const groups = data.comparison(snapshot, first, second, direction);
  const total = groups.reduce((sum, { members }) => sum + members.length, 0);
  const count = (relation: Relation) => groups.find((group) => group.relation === relation)!.members.length || 'none';
  const [here, there] = [first, second].map((iso3) => nameInText(data.country(iso3)));
  if (direction === 'in') {
    return `Of the ${total} other passports, ${count('both')} are let in by both, ${count('out')} by ${here} only, ` +
      `${count('in')} by ${there} only and ${count('neither')} by neither.`;
  }
  return `Of the ${total} other places, ${count('both')} open to both, ${count('out')} to ${here} only, ` +
    `${count('in')} to ${there} only and ${count('neither')} to neither.`;
}

interface Corrected {
  baseDate: string;
  inForceOnBaseDate: number;
  checkedUntil: string;
}

/** How the rules of a date were collected, and what that date cannot show. */
export function dateNote(snapshot: string, data: Dataset, facts: StoryFacts): string {
  const { date, comparable, pandemic, correctedCorridors } = data.snapshot(snapshot);
  if (correctedCorridors) {
    const { baseDate, inForceOnBaseDate, checkedUntil } = facts.detail<Corrected>('corrected-corridors');
    return `The rules were collected on ${inFull(baseDate)}. We then corrected ${correctedCorridors} of them from dated sources. ` +
      `${inForceOnBaseDate} of those changes were already in force that day. We checked until ${inFull(checkedUntil)}.`;
  }
  if (pandemic) return `On ${inFull(date)} many borders were closed by the pandemic, which hides the usual rules.`;
  if (!comparable.opensDoor) return `The source of ${inFull(date)} filed e-visas together with visas on arrival, so open doors cannot be counted.`;
  return `The rules were collected on ${inFull(date)}.`;
}

/** One-way doors into a country usually open for passports that open more doors, whatever group they are in. */
function unreturnedDoors(name: string, iso3: Iso3, letInOnly: Iso3[], data: Dataset): string {
  const Name = capitalised(name);
  if (data.welcome(LATEST, iso3) === 0) return `${Name} lets in nobody without a visa arranged first, so all its open doors lead one way: out.`;
  if (letInOnly.length === 0) return `Every country that ${name} lets in also lets you in.`;

  const more = letInOnly.filter((other) => data.openDoors(LATEST, other) > data.openDoors(LATEST, iso3)).length;
  if (letInOnly.length === 1) {
    return `${Name} lets in one country that does not let you in. Its passport opens ${more === 1 ? 'more' : 'no more'} doors than yours.`;
  }
  const start = `${Name} lets in ${inWords(letInOnly.length)} countries that do not let you in.`;
  if (more === letInOnly.length) return `${start} All of their passports open more doors than yours.`;
  if (more === 0) return `${start} None of their passports opens more doors than yours.`;
  return `${start} Of their passports, ${inWords(more)} ${more === 1 ? 'opens' : 'open'} more doors than yours.`;
}
