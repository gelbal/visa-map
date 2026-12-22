// ABOUTME: Checks the simplified world topology that ships with the site.
// ABOUTME: Guards its size, its ids and which countries it draws; tiny states are drawn as dots from countries.json.
import { statSync } from 'node:fs';
import { geoContains, geoDistance } from 'd3-geo';
import { feature } from 'topojson-client';
import { describe, expect, it } from 'vitest';
import { topology as world } from './real-data.ts';

const file = new URL('../../src/geometry/world.topo.json', import.meta.url);
const countries = feature(world, world.objects.countries).features;
const byName = new Map(countries.map((country) => [country.properties.name, country]));
const disputed = new Map(
  feature(world, world.objects.disputed).features.map(({ properties, geometry }) => [properties.name, geometry]),
);

type Place = [lon: number, lat: number];
const ownersOf = (place: Place) => countries.filter((country) => geoContains(country, place)).map((c) => c.properties.name);

/** Degrees between a place and the closest corner of a disputed line. */
function distanceTo(name: string, place: Place): number {
  const lines = (disputed.get(name) as GeoJSON.MultiLineString).coordinates.flat() as Place[];
  return Math.min(...lines.map((corner) => (geoDistance(corner, place) * 180) / Math.PI));
}

describe('world topology', () => {
  it('stays small enough to draw and morph smoothly', () => {
    expect(statSync(file).size).toBeLessThan(130_000);
  });

  it('gives every feature one unique ISO id', () => {
    const ids = countries.map((country) => country.id);
    expect(ids.every((id) => /^(\d{3}|XKX|KAS)$/.test(String(id)))).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('draws countries as ISO 3166 lists them', () => {
    expect(byName.has('Somaliland')).toBe(false);
    expect(byName.has('N. Cyprus')).toBe(false);
    expect(byName.has('Kosovo')).toBe(true);
  });

  it('leaves out Antarctica', () => {
    expect(byName.has('Antarctica')).toBe(false);
  });
});

describe('contested places', () => {
  it('draws Gaza and the West Bank as Palestine', () => {
    expect(ownersOf([34.35, 31.4])).toEqual(['Palestine']);
    expect(ownersOf([35.2, 31.9])).toEqual(['Palestine']);
  });

  it('draws Crimea with Ukraine and marks the line of control', () => {
    expect(ownersOf([34.1, 45.2])).toEqual(['Ukraine']);
    expect(distanceTo('Crimea', [34.4, 46.1])).toBeLessThan(0.7);
  });

  it('draws Western Sahara whole and marks its outline', () => {
    expect(ownersOf([-13.1, 27.1])).toEqual(['W. Sahara']);
    expect(ownersOf([-15.5, 23.8])).toEqual(['W. Sahara']);
    expect(distanceTo('Western Sahara', [-8.7, 27.7])).toBeLessThan(0.1);
    expect(distanceTo('Western Sahara', [-17, 21.2])).toBeLessThan(0.6);
  });

  it('marks the ceasefire line on the Golan Heights', () => {
    expect(distanceTo('Golan Heights', [35.8, 32.7])).toBeLessThan(0.1);
    expect(distanceTo('Golan Heights', [35.9, 33.4])).toBeLessThan(0.1);
  });

  it('marks the lines of control in Kashmir and no other part of those borders', () => {
    expect(distanceTo('Kashmir', [77, 35.1])).toBeLessThan(0.1);
    expect(distanceTo('Kashmir', [79, 34])).toBeLessThan(1);
    const latitudes = (disputed.get('Kashmir') as GeoJSON.MultiLineString).coordinates.flat().map(([, lat]) => lat);
    expect(Math.min(...latitudes)).toBeGreaterThan(32);
  });

  it('does not leave a hole in the map at the Siachen Glacier', () => {
    expect(ownersOf([77.2, 35.4])).toEqual(['Siachen Glacier']);
  });
});
