// ABOUTME: Looks up the numbers that the story quotes, by the ids in findings.json.
// ABOUTME: An id that does not exist is an error, which stops the build, because the story is rendered at build time.
import type { Correction, Findings, Iso3, PassportCounts, Passports } from './contract.ts';

export interface Ranked {
  iso3: Iso3;
}

export class StoryFacts {
  readonly #findings: Findings;
  readonly #passports: Passports;
  readonly #corrections: Correction[];

  constructor({ findings, passports, corrections }: { findings: Findings; passports: Passports; corrections: Correction[] }) {
    this.#findings = findings;
    this.#passports = passports;
    this.#corrections = corrections;
  }

  number(id: string): number {
    const { value } = this.#finding(id);
    if (typeof value !== 'number') throw new Error(`The finding "${id}" is not a number`);
    return value;
  }

  /** A share rounded to a whole percentage, which is how the story says it. */
  percent(id: string): string {
    return `${Math.round(this.number(id))}%`;
  }

  /** A share that is a lower limit, so it is never rounded up. */
  atLeast(id: string): string {
    return `${Math.floor(this.number(id))}%`;
  }

  detail<T>(id: string): T {
    const { detail } = this.#finding(id);
    if (detail === undefined) throw new Error(`The finding "${id}" has no detail`);
    return detail as T;
  }

  /** The country at the top of the ranking behind a finding. */
  first<T extends Ranked>(id: string): T {
    return this.detail<{ ranking: T[] }>(id).ranking[0];
  }

  passport(iso3: Iso3): PassportCounts {
    const counts = this.#passports.passports[iso3];
    if (!counts) throw new Error(`passports.json has no "${iso3}"`);
    return counts;
  }

  /** The day a rule change took effect. */
  changedOn(id: string): string {
    const correction = this.#corrections.find((candidate) => candidate.id === id);
    if (!correction) throw new Error(`corrections.json has no "${id}"`);
    return inFull(correction.effective);
  }

  #finding(id: string) {
    if (!Object.hasOwn(this.#findings, id)) throw new Error(`findings.json has no "${id}"`);
    return this.#findings[id];
  }
}

const dates = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const inFull = (isoDate: string) => dates.format(Date.parse(isoDate));

export const monthOf = (isoDate: string) => inFull(isoDate).replace(/^\d+ /, '');
