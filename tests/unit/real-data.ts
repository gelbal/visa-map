// ABOUTME: Reads the real site data and geometry from disk for tests that run in Node.
// ABOUTME: Tests never use invented visa data.
import { readFileSync } from 'node:fs';
import type { Communities, Correction, Country, Findings, Matrices, Meta, Passports } from '../../src/data/contract.ts';
import type { WorldTopology } from '../../src/geometry/world.ts';

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')) as T;
}

export const countries = readJson<Country[]>('public/data/countries.json');
export const matrices = readJson<Matrices>('public/data/matrices.json');
export const meta = readJson<Meta>('public/data/meta.json');
export const communities = readJson<Communities>('public/data/communities.json');
export const findings = readJson<Findings>('public/data/findings.json');
export const passports = readJson<Passports>('public/data/passports.json');
export const corrections = readJson<Correction[]>('public/data/corrections.json');
export const topology = readJson<WorldTopology>('src/geometry/world.topo.json');
