// ABOUTME: Sentences about the reader's own passport, with a version for every count that can be zero.
// ABOUTME: Numbers come from passports.json; names of countries arrive ready for use in a sentence.
import type { AccessCode, GroupChanges, Iso3, PassportCounts, Passports } from './contract.ts';
import { capitalised, nameInText } from './country-names.ts';
import { LEAST_CONFIDENCE, type Dataset, type Relation } from './dataset.ts';
import { plural } from './facts.ts';
import { inFull, type StoryFacts } from './story-facts.ts';
import { doorExamples, keptDoors, tradeFor, type DoorExample } from '../scene/examples.ts';
import { SMALL_PLACE } from '../scene/names.ts';
import { FIRST_YEAR, LATEST, type Direction } from '../scene/scene.ts';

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

/** What is left of a passport after trading it for an Afghan one, and which places are hardest to find on the map. */
export function tradeWords(reader: Iso3, data: Dataset): { headline: string; colours: string; places: string; smallest: string } {
  const named = (iso3: Iso3) => nameInText(data.country(iso3));
  const { from, to } = tradeFor(reader, data);
  const kept = keptDoors(reader, data);
  const before = data.openDoors(LATEST, from);
  const isReaders = from === reader;
  const ownDoor = data.opensDoor(data.access(LATEST, to, from)) ? ` One of them leads to ${named(from)} itself.` : '';
  const headline = isReaders
    ? `Trade your passport for an Afghan one, and ${kept.length} of your ${before} doors stay open`
    : `An Afghan passport opens ${kept.length} of the ${before} doors that one from ${named(from)} opens`;
  const colours = isReaders
    ? 'Dark green places let in both passports. The lighter ones are the doors you would lose. ' +
      `An Afghan passport opens ${data.openDoors(LATEST, to)} doors in all, the fewest here.${ownDoor}`
    : `Dark green places let in both passports. The lighter ones open to ${named(from)} only. No other passport here opens so few doors as an Afghan one.`;

  const gained = data.comparison(LATEST, from, to, 'out').find(({ relation }) => relation === 'in')!.members;
  const extra = gained.length > 0 ? ` You would gain ${inWords(gained.length)}: ${listOf(gained, data)}.` : '';
  const people = (iso3: Iso3) => data.country(iso3).population;
  const small = kept.filter((iso3) => people(iso3) < SMALL_PLACE).sort((a, b) => people(a) - people(b));
  const examples = new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(small.slice(0, 3).map(named));
  const places = `Of the doors that stay open, ${inWords(small.length)} lead to places with fewer than ${SMALL_PLACE / 1e6} million people. ` +
    `Look for ${examples}.${extra}`;
  return { headline, colours, places, smallest: named(small[0]) };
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

/** Whether the reader's country is still in the group it was in when this project first looked, and how sure that is. */
export function moveSentence(name: string, iso3: Iso3, data: Dataset, facts: StoryFacts): string {
  const notCovered = data.snapshot(FIRST_YEAR).reconstructed!.notCovered.some(({ passport }) => passport === iso3);
  if (notCovered) return `The rules of 2014 for a passport from ${name} could not be rebuilt.`;

  const [then, now] = [FIRST_YEAR, LATEST].map((snapshot) => data.groupOf(snapshot, iso3));
  const Name = capitalised(name);
  const doubt = facts.detail<GroupChanges>('groups-then-and-now').closeCalls.includes(iso3) ? ' That is a close call.' : '';
  if (then?.id === now?.id) return `${Name} ${now ? `is still in the group ${now.label}` : 'was in no group, and still is in none'}.${doubt}`;
  if (!now) return `${Name} was in the group ${then!.label}, and is in no group now.${doubt}`;
  return `${Name} was in ${then ? `the group ${then.label}` : 'no group'}, and is in ${now.label} now.${doubt}`;
}

/** How many countries are in each of at least two groups, as the end of a sentence. */
export function spreadInWords(parts: { label: string; members: Iso3[] }[]): string {
  const [first, ...rest] = parts.map(({ label, members }) => ({ count: inWords(members.length), label }));
  const others = rest.map(({ count, label }) => `${count} in ${label}`);
  return [`${first.count} are in ${first.label}`, ...others.slice(0, -1), `and ${others.at(-1)}`].join(', ');
}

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
  const { date, comparable, pandemic, correctedCorridors, reconstructed } = data.snapshot(snapshot);
  if (correctedCorridors) {
    const { baseDate, inForceOnBaseDate, checkedUntil } = facts.detail<Corrected>('corrected-corridors');
    return `The rules were collected on ${inFull(baseDate)}. We then corrected ${correctedCorridors} of them from dated sources. ` +
      `${inForceOnBaseDate} of those changes were already in force that day. We checked until ${inFull(checkedUntil)}.`;
  }
  if (reconstructed) {
    return `There is no complete record of the rules of ${inFull(reconstructed.standsFor)}. We rebuilt them from the rules of ` +
      `${inFull(reconstructed.baseDate)} and ${reconstructed.changes} earlier changes. Where we found no clear evidence of a change, the later rule stays.`;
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
