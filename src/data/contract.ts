// ABOUTME: TypeScript types for the JSON files in public/data.
// ABOUTME: Mirrors docs/data-contract.md; change that document first.
export type Iso3 = string;

/**
 * F visa-free, A visa on arrival, T electronic authorisation, E e-visa, R visa required, N no admission,
 * C closed by the pandemic, V on arrival or e-visa (2018 to 2020), - own country, ? no data.
 */
export type AccessCode = 'F' | 'A' | 'T' | 'E' | 'R' | 'N' | 'C' | 'V' | '-' | '?';

export interface Snapshot {
  id: string;
  date: string;
  source: string;
  sourceUrl: string;
  sourceCommit?: string;
  license: string;
  /** Which counts mean the same thing in this snapshot as in the latest one. */
  comparable: { opensDoor: boolean; visaFree: boolean };
  /** Borders were closed, which hides the usual rules. */
  pandemic: boolean;
  /** How many rules were changed after the last full collection. Only on the newest snapshot. */
  correctedCorridors?: number;
  note: string;
}

export interface AccessCategory {
  code: AccessCode;
  key: string;
  label: string;
  /** Null when the source cannot tell, or when the question makes no sense. */
  opensDoor: boolean | null;
}

export interface Meta {
  generatedAt: string;
  latestSnapshot: string;
  snapshots: Snapshot[];
  categories: AccessCategory[];
}

export interface Country {
  iso3: Iso3;
  iso2: string;
  /** Null for Kosovo, which has no ISO numeric code. */
  numeric: string | null;
  name: string;
  region: string;
  subregion: string;
  /** A member of the Schengen area on the date of the latest snapshot. */
  schengen: boolean;
  population: number;
  lon: number;
  lat: number;
}

export interface Matrices {
  order: Iso3[];
  snapshots: Record<string, string[]>;
}

export interface CommunityGroup {
  /** Stable across snapshots, so a colour can belong to it. */
  id: string;
  members: Iso3[];
  /** Share of runs in which each member landed with most of its group. */
  confidence: Record<Iso3, number>;
}

export interface CommunitySnapshot {
  modularity: number;
  stability: number;
  groups: CommunityGroup[];
  ungrouped: Iso3[];
  /** Every country, group by group, for drawing all rules at once. */
  order: Iso3[];
}

export interface Communities {
  method: string;
  /** Snapshots hidden behind pandemic closures are absent. */
  snapshots: Record<string, CommunitySnapshot | undefined>;
}

export interface Finding {
  value: unknown;
  unit: string;
  snapshot: string;
  detail?: unknown;
}

export type Findings = Record<string, Finding>;

/** One passport in the latest snapshot. Together, both, onlyOut, onlyIn and neither cover every other country. */
export interface PassportCounts {
  rank: number;
  /** How many other passports open as many doors. */
  rankSharedWith: number;
  out: number;
  in: number;
  both: number;
  onlyOut: number;
  onlyIn: number;
  neither: number;
  /** Destinations that need no visa, or only an online registration, per snapshot in `series`. */
  noVisa: number[];
}

export interface Passports {
  snapshot: string;
  /** The snapshots that `noVisa` covers. */
  series: string[];
  passports: Record<Iso3, PassportCounts>;
}

/** A dated rule change that brings the newest snapshot up to date. */
export interface Correction {
  id: string;
  destination: Iso3;
  passports: Iso3[];
  code: AccessCode;
  /** ISO date from which the rule applies. */
  effective: string;
  sourceTitle: string;
  sourceUrl: string;
  reason: string;
}
