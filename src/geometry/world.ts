// ABOUTME: Projects the world into a box and prepares the outlines of every passport country.
// ABOUTME: Each country also gets a dot, for the scales at which its real outline is too small to see.
import { geoEqualEarth, geoPath, type GeoProjection } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { Country } from '../data/contract.ts';
import type { Box } from '../layout/placement.ts';
import { createMorph, type Morph } from './morph.ts';
import { regions, type RegionId } from './regions.ts';
import { collectRings, ringArea, ringCentre, type Point, type Ring } from './rings.ts';

export type WorldTopology = Topology<{
  countries: GeometryCollection<{ name: string }>;
  /** Contested borders, by the name of the place. */
  disputed: GeometryCollection<{ name: string }>;
}>;

export interface MapShape {
  centre: Point;
  dot: Morph;
  /** Missing for states too small to be in the geometry at all. */
  outline?: Morph;
  /** Area of the largest landmass in square pixels, before zooming. */
  area: number;
}

export interface Camera {
  zoom: number;
  x: number;
  y: number;
}

export interface WorldMap {
  /** One per country, in the order of countries.json. */
  shapes: MapShape[];
  /** Land that has no passport of its own in the data, as one SVG path. */
  background: string;
  /** Land the data says nothing about. */
  noData: string;
  /** Contested borders. */
  disputed: string;
  dotRadius: number;
  /** Height of the whole world, in pixels. */
  height: number;
  /** Where to stand to see a region fill a frame. The whole world stands in its middle. */
  cameraOn: (region: RegionId, frame: Box) => Camera;
}

// Turning the globe 11 degrees puts the edge of the map in the Bering Strait, so Russia stays in one piece.
const ROTATION: [number, number] = [-11, 0];
const DOT_CORNERS = 24;
const WESTERN_SAHARA = '732';

export function projectWorld(topology: WorldTopology, countries: Country[], box: Box): WorldMap {
  const land = feature(topology, topology.objects.countries);
  const dotRadius = Math.max(2.4, box.width / 260);
  const places: GeoJSON.Feature = {
    type: 'Feature',
    properties: {},
    geometry: { type: 'MultiPoint', coordinates: countries.map(({ lon, lat }) => [lon, lat]) },
  };
  const projection = geoEqualEarth()
    .rotate(ROTATION)
    // The outlines have short enough edges already: bending them further adds no points, only time.
    .precision(0)
    .fitExtent(
      [[dotRadius, dotRadius], [box.width - dotRadius, box.height - dotRadius]],
      { type: 'FeatureCollection', features: [...land.features, places] },
    );
  const path = geoPath(projection);
  const dot = createMorph([circle(dotRadius)], [0, 0]);
  const geometryById = new Map(land.features.map(({ id, geometry }) => [String(id), geometry]));

  const shapes = countries.map((country): MapShape => {
    const geometry = geometryById.get(featureId(country));
    const rings = geometry ? collectRings(path, geometry) : [];
    if (rings.length === 0) return { centre: projection([country.lon, country.lat])!, dot, area: 0 };
    const centre = ringCentre(rings[0]);
    return { centre, dot, outline: createMorph(rings, centre), area: Math.abs(ringArea(rings[0])) };
  });

  const passports = new Set(countries.map(featureId));
  const territories = land.features.filter(({ id }) => !passports.has(String(id)));
  const draw = (features: GeoJSON.Feature[]) => path({ type: 'FeatureCollection', features }) ?? '';

  return {
    shapes,
    background: draw(territories.filter(({ id }) => id !== WESTERN_SAHARA)),
    noData: draw(territories.filter(({ id }) => id === WESTERN_SAHARA)),
    disputed: draw(feature(topology, topology.objects.disputed).features),
    dotRadius,
    height: box.height,
    cameraOn: (region, frame) => cameraOn(region, projection, box, frame),
  };
}

/** Features carry ISO numeric codes, except Kosovo, which has none and uses its alpha-3 code. */
function featureId(country: Country): string {
  return country.numeric ?? country.iso3;
}

function circle(radius: number): Ring {
  return Array.from({ length: DOT_CORNERS }, (_, i) => {
    const angle = (i / DOT_CORNERS) * 2 * Math.PI;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
}

function cameraOn(region: RegionId, projection: GeoProjection, box: Box, frame: Box): Camera {
  const area = regions[region].box;
  if (!area) {
    // A long legend can leave less height than the world was drawn for.
    const zoom = Math.min(1, frame.height / box.height);
    return { zoom, x: (frame.width - box.width * zoom) / 2, y: (frame.height - box.height * zoom) / 2 };
  }

  const [west, south, east, north] = area;
  const middle = (west + east) / 2;
  const edge = [
    [west, south], [middle, south], [east, south],
    [west, north], [middle, north], [east, north],
  ].map((corner) => projection(corner as Point)!);
  const xs = edge.map(([x]) => x);
  const ys = edge.map(([, y]) => y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];

  const zoom = Math.min(frame.width / (right - left), frame.height / (bottom - top));
  return {
    zoom,
    x: frame.width / 2 - (zoom * (left + right)) / 2,
    y: frame.height / 2 - (zoom * (top + bottom)) / 2,
  };
}
