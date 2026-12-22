// ABOUTME: Loads the site's own JSON files, all at once.
// ABOUTME: A file that is missing or broken stops the load with a clear error.
import worldUrl from '../geometry/world.topo.json?url';
import type { WorldTopology } from '../geometry/world.ts';
import type { Communities, Correction, Country, Findings, Matrices, Meta, Passports } from './contract.ts';
import { Dataset } from './dataset.ts';

export interface Site {
  data: Dataset;
  findings: Findings;
  passports: Passports;
  corrections: Correction[];
  topology: WorldTopology;
}

export async function loadSite(base: string): Promise<Site> {
  const [meta, countries, matrices, communities, findings, passports, corrections, topology] = await Promise.all([
    loadJson<Meta>(`${base}data/meta.json`),
    loadJson<Country[]>(`${base}data/countries.json`),
    loadJson<Matrices>(`${base}data/matrices.json`),
    loadJson<Communities>(`${base}data/communities.json`),
    loadJson<Findings>(`${base}data/findings.json`),
    loadJson<Passports>(`${base}data/passports.json`),
    loadJson<Correction[]>(`${base}data/corrections.json`),
    loadJson<WorldTopology>(worldUrl),
  ]);
  return { data: new Dataset({ meta, countries, matrices, communities }), findings, passports, corrections, topology };
}

async function loadJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url}: ${response.status} ${response.statusText}`);
  return response.json() as Promise<T>;
}
