// ABOUTME: Says in words what a country's place and colour mean in a scene.
// ABOUTME: The tooltip, the screen-reader labels, and the group headings all use these words.
import type { palette } from '../colour/palette.ts';
import { barLayouts, type Scene } from '../scene/scene.ts';
import { speaksForSchengen } from '../scene/support.ts';
import type { Iso3 } from './contract.ts';
import { capitalised, nameInText } from './country-names.ts';
import type { Dataset, Relation } from './dataset.ts';
import { inFull } from './story-facts.ts';

export const NO_GROUP = 'In no group';
export const NO_GROUPS_KNOWN = 'The groups are not known for this date';

const inThousands = new Intl.NumberFormat('en', { maximumSignificantDigits: 3 });
const inWords = new Intl.NumberFormat('en', { notation: 'compact', compactDisplay: 'long', maximumSignificantDigits: 3 });

export function peopleOf(count: number): string {
  return `${count < 1e6 ? inThousands.format(count) : inWords.format(count)} people`;
}

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

export function factAbout(iso3: Iso3, scene: Scene, data: Dataset): string {
  const { layout, colour, subject, other, snapshot, direction } = scene;
  const opens = `opens ${plural(data.openDoors(snapshot, iso3), 'door')}`;
  const letsIn = `lets in ${plural(data.welcome(snapshot, iso3), 'passport')}`;
  if (layout === 'by-balance') return `${opens}, ${letsIn}`;
  if (layout === 'by-year') {
    const series = data.noVisaSeries(iso3);
    const [first, last] = [series[0], series.at(-1)!];
    return `no visa needed for ${plural(last.value, 'place')}, ${first.value} in ${first.date.slice(0, 4)}`;
  }
  switch (colour) {
    case 'plain':
    case 'openness': {
      const doors = direction === 'out' ? opens : letsIn;
      return layout === 'by-people' ? `${doors}, ${peopleOf(data.country(iso3).population)}` : doors;
    }
    case 'access':
      return data.category(data.rule(direction, snapshot, subject, iso3)).label;
    case 'admission': {
      const answer = admissionOf(iso3, scene, data);
      return barLayouts.includes(layout) ? `${opens}, ${answer.charAt(0).toLowerCase()}${answer.slice(1)}` : answer;
    }
    case 'relation': {
      const relation = data.relation(snapshot, subject, iso3);
      return relation ? relationLabel(relation, scene, data) : data.category('-').label;
    }
    case 'comparison': {
      const relation = data.compared(snapshot, subject, other!, iso3, direction);
      return relation ? comparisonLabel(relation, scene, data) : 'One of the two';
    }
    case 'community':
      return groupIn(snapshot, iso3, data);
  }
}

const schengenSize = (data: Dataset) => data.countries.filter(({ schengen }) => schengen).length;

/** Who decides, in as few words as a legend has room for. */
export const admissionHost = (scene: Scene, data: Dataset) =>
  speaksForSchengen(scene, data) ? 'Schengen' : nameInText(data.country(scene.subject));

function admissionLabel(isLetIn: boolean, scene: Scene, data: Dataset): string {
  if (speaksForSchengen(scene, data)) return `Let in by ${isLetIn ? 'all' : 'none of the'} ${schengenSize(data)} Schengen countries`;
  return `${isLetIn ? 'Let' : 'Not let'} in by ${nameInText(data.country(scene.subject))}`;
}

function admissionOf(iso3: Iso3, scene: Scene, data: Dataset): string {
  if (speaksForSchengen(scene, data) && data.country(iso3).schengen) return `One of the ${schengenSize(data)} Schengen countries`;
  if (iso3 === scene.subject) return data.category('-').label;
  const isLetIn = data.letsIn(scene.snapshot, scene.subject, iso3);
  return isLetIn === null ? data.category('?').label : admissionLabel(isLetIn, scene, data);
}

function groupIn(snapshot: string, iso3: Iso3, data: Dataset): string {
  if (!data.communities(snapshot)) return NO_GROUPS_KNOWN;
  const group = data.groupOf(snapshot, iso3);
  return group ? groupName(group.id) : NO_GROUP;
}

/**
 * Where more than half of a group's members are. In the latest snapshot, more than half of the countries there are in the group too.
 * A name says nothing about the other members, who can be anywhere, or about why the group exists.
 */
const groupPlaces: Record<keyof typeof palette.communities, string> = {
  west: 'Europe',
  commonwealth: 'Africa and Caribbean',
  eurasia: 'Asia',
  'west-africa': 'West Africa',
  gulf: 'Gulf',
  'south-asia': 'India, Nepal and Bhutan',
  'sudan-syria': 'Sudan and Syria',
};

export const groupPlace = (id: string) => (groupPlaces as Record<string, string>)[id];
export const groupName = (id: string) => `${groupPlace(id)} group`;

/** Speaks to the reader about their own passport, and names any other. */
export function relationLabel(relation: Relation, { reader, subject }: Scene, data: Dataset): string {
  const isReader = subject === reader;
  const name = nameInText(data.country(subject));
  return {
    both: 'Open both ways',
    out: isReader ? 'Open to you only' : `Open to ${name}, not to them`,
    in: isReader ? 'Open to them only' : `Open to them, not to ${name}`,
    neither: 'Closed both ways',
    unknown: data.category('?').label,
  }[relation];
}

export function comparisonLabel(relation: Relation, { subject, other, direction }: Scene, data: Dataset): string {
  const [first, second] = [subject, other!].map((iso3) => nameInText(data.country(iso3)));
  const isOut = direction === 'out';
  return {
    both: isOut ? 'Open to both' : 'Let in by both',
    out: isOut ? `Open to ${first} only` : `Let in by ${first} only`,
    in: isOut ? `Open to ${second} only` : `Let in by ${second} only`,
    neither: isOut ? 'Open to neither' : 'Let in by neither',
    unknown: data.category('?').label,
  }[relation];
}

/** How many countries of a group stand in each relation to the subject, in one line. */
export function relationSummary(members: Iso3[], scene: Scene, data: Dataset): string {
  const { snapshot, subject, reader } = scene;
  const count = Map.groupBy(members, (iso3) => data.relation(snapshot, subject, iso3));
  const who = subject === reader ? 'you' : nameInText(data.country(subject));
  const parts: [Relation, string][] = [
    ['both', 'both ways'], ['out', `to ${who} only`], ['in', 'to them only'],
    ['neither', 'closed'], ['unknown', 'unknown'],
  ];
  return parts.filter(([relation]) => count.has(relation)).map(([relation, words]) => `${count.get(relation)!.length} ${words}`).join(', ');
}

/** The part of that line that fits a small screen. */
export function twoWayDoors(members: Iso3[], { snapshot, subject }: Scene, data: Dataset): string {
  const count = members.filter((iso3) => data.relation(snapshot, subject, iso3) === 'both').length;
  return `${count || 'none'} both ways`;
}

/** One entry rule as a sentence, from one passport to one country. */
export function ruleInWords(passport: Iso3, destination: Iso3, snapshot: string, data: Dataset): string {
  const [from, to] = [passport, destination].map((iso3) => nameInText(data.country(iso3)));
  const start = `With a passport from ${from}, ${to}`;
  switch (data.access(snapshot, passport, destination)) {
    case 'F': return `${start} asks for no visa.`;
    case 'A': return `${start} gives a visa on arrival.`;
    case 'T': return `${start} asks for a short online registration before travel, and no visa.`;
    case 'E': return `${start} asks for an e-visa, applied for online before travel.`;
    case 'R': return `${start} asks for a visa before travel.`;
    case 'N': return `${start} refuses entry.`;
    case 'C': return `${start} had closed its border because of the pandemic.`;
    case 'V': return `${start} gave a visa on arrival or an e-visa. The source did not say which.`;
    case '-': return `${capitalised(from)} is the passport’s own country.`;
    case '?': return `There is no data for ${to} with a passport from ${from} on this date.`;
  }
}

/** The year of a snapshot. Two snapshots can share one, and then the month tells them apart. */
export function dateLabel(snapshot: string, data: Dataset): string {
  const { date } = data.snapshot(snapshot);
  const year = date.slice(0, 4);
  const isAlone = data.meta.snapshots.filter((other) => other.date.startsWith(year)).length === 1;
  return isAlone ? year : inFull(date).replace(/^\d+ (\w{3})\w*/, '$1');
}

/** One sentence for the whole scene. It names the visual for screen readers and captions it for everyone. */
export function sceneTitle(scene: Scene, data: Dataset): string {
  const { layout, colour, subject, other, direction, snapshot } = scene;
  const name = nameInText(data.country(subject));
  const second = other ? nameInText(data.country(other)) : 'another country';
  const isOut = direction === 'out';
  const date = dateLabel(snapshot, data);
  if (layout === 'matrix') return `Every passport against every destination, ${date}`;
  if (layout === 'by-balance') return `Doors each passport opens against passports each country lets in, ${date}`;
  if (layout === 'by-year') return 'Places each passport enters without a visa, year by year';

  const admission = `which passports ${speaksForSchengen(scene, data) ? 'the Schengen countries let' : `${name} lets`} in`;
  const topic = {
    plain: 'country',
    openness: isOut ? 'how many doors each passport opens' : 'how many passports each country lets in',
    access: isOut ? `what a passport from ${name} needs to enter` : `what each passport needs to enter ${name}`,
    admission: barLayouts.includes(layout) ? `how many doors each passport opens, coloured by ${admission}` : admission,
    relation: `whether doors are open both ways with ${name}`,
    comparison: isOut ? `what opens to ${name} and to ${second}` : `which passports ${name} and ${second} let in`,
    community: 'which countries open their doors to each other',
  }[colour];
  const arrangement = {
    map: 'The world',
    tiles: 'One tile per country',
    'by-access': 'Countries queued',
    'by-relation': 'Countries sorted',
    'by-comparison': 'Countries sorted',
    'by-community': 'Groups of countries',
    'by-region': 'Regions of the world',
    'by-doors': 'Bars ranked',
    'by-people': 'Bars as wide as populations, ranked',
  }[layout];
  // Who is let in only sets the colour. The place or the height says something else.
  const link = colour === 'admission' && !barLayouts.includes(layout) ? ', coloured by' : ' by';
  return `${arrangement}${link} ${topic}, ${date}`;
}
