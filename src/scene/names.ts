// ABOUTME: Decides which countries a scene names, in order of importance. The data chooses them, not a typed list.
// ABOUTME: The layout then finds room for as many of these names as fit.
import type { Iso3 } from '../data/contract.ts';
import type { Dataset } from '../data/dataset.ts';
import type { Scene } from './scene.ts';
import { speaksForSchengen } from './support.ts';

const SMALL_MAP_NAMES = 9;
const LARGEST_POPULATIONS = 9;
const OUTLIERS = 4;
/** How many passports are named that break the pattern of who a country lets in. */
const OUT_OF_PLACE = 3;
/** Sources disagree about how open Djibouti is, so it is not an example of anything (see docs/methodology.md). */
const DISPUTED_RULES: Iso3[] = ['DJI'];
/** A place with fewer people is hard to find on a world map. The story counts these places with the same limit. */
export const SMALL_PLACE = 1_500_000;
/** Two passports that share more doors than this have no short list worth naming. */
export const MOST_SHARED = 25;
/** A list of doors up to this long is worth reading. A longer one is on the map. */
export const MOST_LISTED = 5;

/** The words beside the scatter give these as examples, so the picture names them before it looks for outliers. */
const IN_THE_WORDS: Iso3[] = ['BDI', 'TUV', 'KEN', 'WSM', 'PRK', 'TKM'];

/** The words beside the map of the groups name these: countries that stand with a group from elsewhere, and two regions that are divided. */
const ON_THE_MAP_OF_GROUPS: Iso3[] = ['SGP', 'JPN', 'CHN', 'BRA', 'EGY', 'ISR', 'BGD', 'PER'];

/** The reader and the subject come first, so they get the best places. */
export function namedIn(scene: Scene, data: Dataset): Iso3[] {
  const { reader, subject, other } = scene;
  const about = speaksForSchengen(scene, data) ? [] : [subject];
  return [...new Set([reader, ...about, ...(other ? [other] : []), ...notable(scene, data)])];
}

function notable(scene: Scene, data: Dataset): Iso3[] {
  const { layout, colour, subject, other, snapshot, direction, spotlight } = scene;
  const people = (iso3: Iso3) => data.country(iso3).population;
  const doors = (iso3: Iso3) => data.doors(direction, snapshot, iso3);
  const most = (value: (iso3: Iso3) => number, codes: readonly Iso3[] = data.codes) => {
    const valueOf = new Map(codes.map((iso3) => [iso3, value(iso3)]));
    return codes.toSorted((a, b) => valueOf.get(b)! - valueOf.get(a)!);
  };

  switch (layout) {
    case 'by-doors': {
      const ends = [most(doors)[0], most(doors).at(-1)!];
      return colour === 'admission' ? [...outOfPlace(scene, data, most(doors)), ...ends] : ends;
    }
    case 'by-people':
      return most(people).slice(0, LARGEST_POPULATIONS);
    case 'by-balance': {
      const certain = data.codes.filter((iso3) => !DISPUTED_RULES.includes(iso3));
      const balance = most((iso3) => data.welcome(snapshot, iso3) - data.openDoors(snapshot, iso3), certain);
      const [top] = most((iso3) => data.openDoors(snapshot, iso3));
      const bottom = most((iso3) => data.openDoors(snapshot, iso3)).at(-1)!;
      const [openest, closest] = [balance.slice(0, OUTLIERS), balance.slice(-OUTLIERS).reverse()];
      return [bottom, ...IN_THE_WORDS, ...openest.flatMap((iso3, i) => [iso3, closest[i]]), top];
    }
    case 'by-year': {
      const change = (iso3: Iso3) => {
        const series = data.noVisaSeries(iso3);
        return series.at(-1)!.value - series[0].value;
      };
      return [most(change)[0], most(change).at(-1)!, most((iso3) => data.openDoors(snapshot, iso3))[0]];
    }
    default:
      if (layout === 'map' && scene.focus !== 'world') return most(people);
      if (spotlight.length > 0) return spotlight.toSorted((a, b) => people(a) - people(b));
      if (colour === 'comparison' && other) {
        const comparison = new Map(data.comparison(snapshot, subject, other, direction).map(({ relation, members }) => [relation, members]));
        const [shared, ...changes] = (['both', 'out', 'in'] as const).map((wanted) => comparison.get(wanted)!);
        const listed = changes.filter((places) => places.length <= MOST_LISTED).flat();
        if (shared.length > MOST_SHARED) return listed;
        // The map shows how hard small places are to find, so it names those and leaves the large ones to the reader.
        const worthNaming = layout === 'map' ? shared.filter((iso3) => people(iso3) < SMALL_PLACE) : shared;
        return [...listed, ...worthNaming.toSorted((a, b) => people(a) - people(b))];
      }
      if (layout === 'map' && colour === 'community') return ON_THE_MAP_OF_GROUPS;
      if (layout === 'map' && colour === 'access') {
        const open = direction === 'out' ? data.openDoorsOf(snapshot, subject) : data.admittedBy(snapshot, subject);
        return most(people, open).slice(0, SMALL_MAP_NAMES);
      }
      return [];
  }
}

/**
 * A country usually lets in the passports with many doors, or the ones with few.
 * These are the ones with the most doors on the side where few are expected.
 */
function outOfPlace({ subject, snapshot }: Scene, data: Dataset, ranked: Iso3[]): Iso3[] {
  const others = ranked.filter((iso3) => iso3 !== subject);
  const [letIn, keptOut] = [true, false].map((side) => others.filter((iso3) => data.letsIn(snapshot, subject, iso3) === side));
  if (letIn.length === 0 || keptOut.length === 0) return [];
  const halfway = (codes: Iso3[]) => data.openDoors(snapshot, codes[Math.floor(codes.length / 2)]);
  return (halfway(letIn) > halfway(keptOut) ? keptOut : letIn).slice(0, OUT_OF_PLACE);
}
