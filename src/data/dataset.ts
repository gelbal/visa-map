// ABOUTME: Answers the site's questions about the data: who can go where, and how many doors are open.
// ABOUTME: Wraps the JSON files as they are; it never changes or fills in a value.
import type {
  AccessCategory,
  AccessCode,
  Communities,
  CommunityGroup,
  CommunitySnapshot,
  Country,
  Iso3,
  Matrices,
  Meta,
  Snapshot,
} from './contract.ts';
import type { SeriesPoint } from '../layout/lines.ts';
import type { Direction } from '../scene/scene.ts';

export interface DataFiles {
  meta: Meta;
  countries: Country[];
  matrices: Matrices;
  communities: Communities;
}

export interface Queue {
  code: AccessCode;
  members: Iso3[];
}

/** Seen from one passport: both ways, open to it only, open to the other only, closed both ways, or no answer. */
export type Relation = 'both' | 'out' | 'in' | 'neither' | 'unknown';

export interface RelationGroup {
  relation: Relation;
  members: Iso3[];
}

/** How many of the doors from one group to every group are open. */
export interface DoorShares {
  id: string;
  /** Percent, in the same order as the groups themselves. */
  shares: number[];
}

const KNOWN_RELATIONS: Relation[] = ['both', 'out', 'in', 'neither'];
/** No visa at all, or only an online registration. The one measure that is comparable since 2018. */
const NO_VISA = 'FT';
/** Below this share of runs a member counts as standing between groups. Set in docs/data-contract.md. */
export const LEAST_CONFIDENCE = 0.7;

export class Dataset {
  readonly countries: Country[];
  readonly codes: Iso3[];
  readonly meta: Meta;
  readonly #matrices: Matrices;
  readonly #communities: Communities;
  readonly #indexOf: Map<Iso3, number>;
  readonly #opensDoor: Map<string, boolean | null>;
  readonly #noVisaSeries = new Map<Iso3, SeriesPoint[]>();
  readonly #openDoors = new Map<string, number>();

  constructor({ meta, countries, matrices, communities }: DataFiles) {
    this.meta = meta;
    this.countries = countries;
    this.codes = countries.map((country) => country.iso3);
    this.#matrices = matrices;
    this.#communities = communities;
    this.#indexOf = new Map(this.codes.map((iso3, i) => [iso3, i]));
    this.#opensDoor = new Map(meta.categories.map((category) => [category.code, category.opensDoor]));
  }

  has(iso3: Iso3): boolean {
    return this.#indexOf.has(iso3);
  }

  country(iso3: Iso3): Country {
    return this.countries[this.#index(iso3)];
  }

  category(code: AccessCode): AccessCategory {
    return this.meta.categories.find((category) => category.code === code)!;
  }

  /** The snapshot to show for a scene; anything unknown, such as an old link, means the latest. */
  snapshotId(wanted: string): string {
    return Object.hasOwn(this.#matrices.snapshots, wanted) ? wanted : this.meta.latestSnapshot;
  }

  snapshot(wanted: string): Snapshot {
    const id = this.snapshotId(wanted);
    return this.meta.snapshots.find((snapshot) => snapshot.id === id)!;
  }

  access(snapshot: string, passport: Iso3, destination: Iso3): AccessCode {
    return this.#rows(snapshot)[this.#index(passport)][this.#index(destination)] as AccessCode;
  }

  /** Null when the source cannot tell. */
  opensDoor(code: AccessCode): boolean | null {
    return this.#opensDoor.get(code)!;
  }

  /** How many destinations a passport opens without a visa arranged beforehand. */
  openDoors(snapshot: string, passport: Iso3): number {
    const key = `${this.snapshotId(snapshot)} ${passport}`;
    const known = this.#openDoors.get(key);
    if (known !== undefined) return known;
    const doors = [...this.#rows(snapshot)[this.#index(passport)]].filter((code) => this.#opensDoor.get(code)).length;
    this.#openDoors.set(key, doors);
    return doors;
  }

  /** How many passports a destination lets in without a visa arranged beforehand. */
  welcome(snapshot: string, destination: Iso3): number {
    const column = this.#index(destination);
    return this.#rows(snapshot).filter((row) => this.#opensDoor.get(row[column])).length;
  }

  /** Doors a passport opens, or passports a country lets in. */
  doors(direction: Direction, snapshot: string, iso3: Iso3): number {
    return direction === 'out' ? this.openDoors(snapshot, iso3) : this.welcome(snapshot, iso3);
  }

  /** What stands between a country and another: seen as a passport, or as a destination. */
  rule(direction: Direction, snapshot: string, iso3: Iso3, other: Iso3): AccessCode {
    return direction === 'out' ? this.access(snapshot, iso3, other) : this.access(snapshot, other, iso3);
  }

  /** Whether a country lets a passport in. Its own citizens can always come home. Null when the source cannot tell. */
  letsIn(snapshot: string, host: Iso3, passport: Iso3): boolean | null {
    return passport === host || this.opensDoor(this.access(snapshot, passport, host));
  }

  openDoorsOf(snapshot: string, passport: Iso3): Iso3[] {
    return this.codes.filter((destination) => this.opensDoor(this.access(snapshot, passport, destination)));
  }

  admittedBy(snapshot: string, destination: Iso3): Iso3[] {
    return this.codes.filter((passport) => this.opensDoor(this.access(snapshot, passport, destination)));
  }

  /** Every other country by the rule between them, in the order of meta.json, without empty groups. */
  queues(snapshot: string, iso3: Iso3, direction: Direction = 'out'): Queue[] {
    return this.meta.categories
      .filter(({ code }) => code !== '-')
      .map(({ code }) => ({
        code,
        members: this.codes.filter((other) => this.rule(direction, snapshot, iso3, other) === code),
      }))
      .filter((queue) => queue.members.length > 0);
  }

  /** Destinations that need no visa or only an online registration, for every date that counts them the same way. */
  noVisaSeries(passport: Iso3): SeriesPoint[] {
    const known = this.#noVisaSeries.get(passport);
    if (known) return known;
    const series = this.meta.snapshots
      .filter(({ comparable }) => comparable.visaFree)
      .map(({ id, date }) => {
        const row = [...this.#rows(id)[this.#index(passport)]];
        return { date, value: row.filter((code) => NO_VISA.includes(code)).length };
      });
    this.#noVisaSeries.set(passport, series);
    return series;
  }

  /** Compares both directions between a passport and another country. Undefined for the passport itself. */
  relation(snapshot: string, passport: Iso3, other: Iso3): Relation | undefined {
    if (passport === other) return undefined;
    const out = this.opensDoor(this.access(snapshot, passport, other));
    const into = this.opensDoor(this.access(snapshot, other, passport));
    return relationOf(out, into);
  }

  /** Every other country by relation. A relation nobody is in stays in the list, because nobody is an answer too. */
  relations(snapshot: string, passport: Iso3): RelationGroup[] {
    return this.#groupByRelation((other) => this.relation(snapshot, passport, other));
  }

  /**
   * Compares two countries by a third: open to both, to the first only, to the second only, or to neither.
   * Undefined for the two countries themselves.
   */
  compared(snapshot: string, first: Iso3, second: Iso3, third: Iso3, direction: Direction): Relation | undefined {
    if (third === first || third === second) return undefined;
    const [toFirst, toSecond] = [first, second].map((iso3) => this.opensDoor(this.rule(direction, snapshot, iso3, third)));
    return relationOf(toFirst, toSecond);
  }

  comparison(snapshot: string, first: Iso3, second: Iso3, direction: Direction): RelationGroup[] {
    return this.#groupByRelation((third) => this.compared(snapshot, first, second, third, direction));
  }

  /** Share of open doors from each group to each group, with the countries in no group last. */
  doorShares(snapshot: string): DoorShares[] {
    const { groups, ungrouped } = this.communities(snapshot)!;
    const blocks = [...groups, { id: 'ungrouped', members: ungrouped }].filter(({ members }) => members.length > 0);
    const share = (from: Iso3[], to: Iso3[]) => {
      const doors = from.flatMap((passport) => to.filter((destination) => destination !== passport)
        .map((destination) => this.opensDoor(this.access(snapshot, passport, destination))));
      return (100 * doors.filter(Boolean).length) / doors.length;
    };
    return blocks.map(({ id, members }) => ({ id, shares: blocks.map((block) => share(members, block.members)) }));
  }

  /** Undefined for snapshots in which pandemic closures hide the communities. */
  communities(snapshot: string): CommunitySnapshot | undefined {
    return this.#communities.snapshots[this.snapshotId(snapshot)];
  }

  groupOf(snapshot: string, iso3: Iso3): CommunityGroup | undefined {
    return this.communities(snapshot)?.groups.find(({ members }) => members.includes(iso3));
  }

  /** Whether a country moved between groups in more than three of ten runs of the method. */
  isBetweenGroups(snapshot: string, iso3: Iso3): boolean {
    const group = this.groupOf(snapshot, iso3);
    return group !== undefined && group.confidence[iso3] < LEAST_CONFIDENCE;
  }

  #groupByRelation(relationTo: (iso3: Iso3) => Relation | undefined): RelationGroup[] {
    const byRelation = Map.groupBy(this.codes, relationTo);
    const relations = byRelation.has('unknown') ? [...KNOWN_RELATIONS, 'unknown' as const] : KNOWN_RELATIONS;
    return relations.map((relation) => ({ relation, members: byRelation.get(relation) ?? [] }));
  }

  #rows(snapshot: string): string[] {
    return this.#matrices.snapshots[this.snapshotId(snapshot)];
  }

  #index(iso3: Iso3): number {
    const index = this.#indexOf.get(iso3);
    if (index === undefined) throw new Error(`${iso3} is not in countries.json`);
    return index;
  }
}

function relationOf(first: boolean | null, second: boolean | null): Relation {
  if (first === null || second === null) return 'unknown';
  if (first) return second ? 'both' : 'out';
  return second ? 'in' : 'neither';
}
