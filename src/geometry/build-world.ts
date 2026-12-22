// ABOUTME: Builds src/geometry/world.topo.json, the simplified 1:50m map the site draws (run with `make geometry`).
// ABOUTME: Follows the ISO 3166 list of countries and marks contested borders. Tiny states are drawn as dots instead.
import { readFileSync, writeFileSync } from 'node:fs';
import { merge, mesh, quantize } from 'topojson-client';
import { topology } from 'topojson-server';
import { filter, filterWeight, presimplify, simplify } from 'topojson-simplify';
import type { MultiPolygon, Polygon, Topology } from 'topojson-specification';
import type { WorldTopology } from './world.ts';

type Country = (Polygon | MultiPolygon) & { id: string; properties: { name: string } };
type Atlas = Topology<{ countries: { type: 'GeometryCollection'; geometries: Country[] } }>;
type Line = GeoJSON.Position[];

// Triangle area in square degrees below which a vertex is dropped. 0.06 keeps about 9,500 vertices,
// which morph at 60 frames a second on a fast laptop and stay followable with the processor slowed down four times.
const MINIMUM_WEIGHT = 0.06;
const GRID_SIZE = 1e4;

// Drawn with every vertex and every part of their land: simplifying drops Gaza.
const KEPT_IN_FULL = ['Palestine'];

// Kosovo has no ISO 3166 numeric code, so it is joined by the alpha-3 code used in countries.json.
const KOSOVO_ID = 'XKX';

// Natural Earth draws these apart; ISO 3166 lists them as part of the country on the right.
const PART_OF: Record<string, string> = { Somaliland: 'Somalia', 'N. Cyprus': 'Cyprus' };

// Antarctica has no passport, and the other has no code and no permanent population.
const LEFT_OUT = ['Antarctica', 'Indian Ocean Ter.'];

// The borders of India with Pakistan and China are contested in Kashmir, which starts at this latitude.
const SOUTH_OF_KASHMIR = 32.3;

function readAtlas(path: string): Atlas {
  return JSON.parse(readFileSync(new URL(`../../node_modules/${path}`, import.meta.url), 'utf8')) as Atlas;
}

// Natural Earth as changed by visionscarto to follow the United Nations: Crimea is drawn with Ukraine,
// Western Sahara is whole, and Gaza is there.
const atlas = readAtlas('visionscarto-world-atlas/world/50m.json');
// Natural Earth itself draws who is in control, so it has the line between Crimea and the rest of Ukraine.
const linesOfControl = readAtlas('world-atlas/countries-50m.json');

function collectCountries(): GeoJSON.Feature<GeoJSON.MultiPolygon, { name: string }>[] {
  const parts = atlas.objects.countries.geometries;
  const seen = new Set<string>();
  const countries = parts.filter(({ id, properties: { name } }) => {
    const isRepeat = seen.has(id);
    seen.add(id);
    return !isRepeat && !(name in PART_OF) && !LEFT_OUT.includes(name);
  });
  return countries.map(({ id, properties: { name } }) => {
    const pieces = parts.filter((part) => part.properties.name === name || PART_OF[part.properties.name] === name);
    return {
      type: 'Feature',
      id: name === 'Kosovo' ? KOSOVO_ID : id,
      properties: { name },
      geometry: merge(atlas, pieces),
    };
  });
}

function border(source: Atlas, one: string, other: string): Line[] {
  const names = [one, other];
  const isBetween = (a: Country, b: Country) =>
    a !== b && names.includes(a.properties.name) && names.includes(b.properties.name);
  return mesh(source, source.objects.countries, (a, b) => isBetween(a as Country, b as Country)).coordinates;
}

function outline(name: string): Line[] {
  const country = atlas.objects.countries.geometries.find((geometry) => geometry.properties.name === name)!;
  return mesh(atlas, country).coordinates;
}

/** The stretches of a line that run north of a latitude. */
function northOf(latitude: number, line: Line): Line[] {
  const stretches: Line[] = [[]];
  for (const place of line) {
    if (place[1] > latitude) stretches.at(-1)!.push(place);
    else if (stretches.at(-1)!.length > 0) stretches.push([]);
  }
  return stretches.filter((stretch) => stretch.length > 1);
}

const crimea = border(linesOfControl, 'Ukraine', 'Russia').filter((line) => line.every(([, lat]) => lat < 47));
const kashmir = [
  ...['Pakistan', 'China'].flatMap((neighbour) => border(atlas, 'India', neighbour)),
  ...outline('Siachen Glacier'),
].flatMap((line) => northOf(SOUTH_OF_KASHMIR, line));

const disputed: Record<string, Line[]> = {
  Crimea: crimea,
  'Golan Heights': border(atlas, 'Israel', 'Syria'),
  Kashmir: kashmir,
  'Western Sahara': outline('W. Sahara'),
};

const detailed = topology({
  countries: { type: 'FeatureCollection', features: collectCountries() },
  disputed: {
    type: 'FeatureCollection',
    features: Object.entries(disputed).map(([name, coordinates]) => ({
      type: 'Feature',
      properties: { name },
      geometry: { type: 'MultiLineString', coordinates },
    })),
  },
} as Record<string, GeoJSON.FeatureCollection>) as WorldTopology;

const keptArcs = new Set(
  detailed.objects.countries.geometries
    .map((geometry) => geometry as Country)
    .filter((country) => KEPT_IN_FULL.includes(country.properties.name))
    .flatMap((country) => country.arcs.flat(2))
    .map(arcIndex),
);

/** TopoJSON writes an arc that is walked backwards as the complement of its index. */
function arcIndex(reference: number): number {
  return reference < 0 ? ~reference : reference;
}

const weighted = presimplify(detailed);
for (const index of keptArcs) {
  for (const vertex of weighted.arcs[index]) vertex[2] = Infinity;
}
const simplified = simplify(weighted, MINIMUM_WEIGHT);

const isLargeEnough = filterWeight(simplified, MINIMUM_WEIGHT);
const withoutSpecks = filter(simplified, (ring, isHole) => {
  const [firstArc] = ring as unknown as number[];
  return keptArcs.has(arcIndex(firstArc)) || isLargeEnough(ring, isHole);
});
writeFileSync(new URL('./world.topo.json', import.meta.url), `${JSON.stringify(quantize(withoutSpecks, GRID_SIZE))}\n`);
