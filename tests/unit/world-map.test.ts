// ABOUTME: Tests the projected world: every passport country is on the map and small states are visible.
// ABOUTME: Uses the real country list and the real geometry at desktop and phone sizes.
import { describe, expect, it } from 'vitest';
import type { RegionId } from '../../src/geometry/regions.ts';
import { projectWorld } from '../../src/geometry/world.ts';
import { layMap } from '../../src/layout/map.ts';
import { countries, topology } from './real-data.ts';

const desktop = { width: 1000, height: 520 };
const phone = { width: 390, height: 220 };
const index = (iso3: string) => countries.findIndex((country) => country.iso3 === iso3);

describe('projectWorld', () => {
  const world = projectWorld(topology, countries, desktop);

  it('gives every passport country a shape or a dot', () => {
    expect(world.shapes).toHaveLength(countries.length);
    for (const shape of world.shapes) expect((shape.outline ?? shape.dot)(0)).toMatch(/^M-?\d+ -?\d+L/);
  });

  it('centres a country on its largest landmass', () => {
    const [usa, canada] = [world.shapes[index('USA')].centre, world.shapes[index('CAN')].centre];
    expect(usa[1]).toBeGreaterThan(canada[1]);
    expect(world.shapes[index('FRA')].centre[0]).toBeGreaterThan(world.shapes[index('PRT')].centre[0]);
  });

  it('keeps land without a passport as background', () => {
    expect(world.background.length).toBeGreaterThan(100);
  });
});

describe('layMap', () => {
  const dotsAt = (box: typeof desktop, region: RegionId) => {
    const world = projectWorld(topology, countries, box);
    const placements = layMap(world, world.cameraOn(region, box));
    return countries.filter((_, i) => placements[i].asDot).map((country) => country.iso3);
  };

  it('draws states too small to see as dots', () => {
    const dots = dotsAt(desktop, 'world');
    expect(dots).toEqual(expect.arrayContaining(['SGP', 'MLT', 'MCO', 'NRU', 'TUV', 'VAT', 'BRB']));
    for (const code of ['FRA', 'TUR', 'BEL', 'ISR']) expect(dots, code).not.toContain(code);
  });

  it('keeps the balance of shapes and dots on a phone', () => {
    const { length } = dotsAt(phone, 'world');
    expect(length).toBeGreaterThan(45);
    expect(length).toBeLessThan(90);
  });

  it('shows the real shape of a small state once the map is close enough', () => {
    expect(dotsAt(desktop, 'world')).toEqual(expect.arrayContaining(['LBN', 'QAT', 'CYP']));
    const close = dotsAt(desktop, 'middle-east');
    for (const code of ['LBN', 'QAT', 'CYP']) expect(close, code).not.toContain(code);
    expect(close).toContain('BHR');
  });

  it.each([desktop, phone])('shows dots without stacking them at $width px', (box) => {
    const world = projectWorld(topology, countries, box);
    const placements = layMap(world, world.cameraOn('world', box));
    const dots = placements.filter((place) => place.asDot);
    dots.forEach((a, i) => {
      for (const b of dots.slice(i + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(world.dotRadius * 1.5);
      }
    });
  });

  it('zooms so that the region fills the box', () => {
    const world = projectWorld(topology, countries, desktop);
    const placements = layMap(world, world.cameraOn('middle-east', desktop));
    const iraq = placements[index('IRQ')];
    expect(iraq.scaleX).toBeGreaterThan(3);
    expect(iraq.x).toBeGreaterThan(0);
    expect(iraq.x).toBeLessThan(desktop.width);
    expect(placements[index('BRA')].x).toBeLessThan(0);
  });
});

describe('contested places on the map', () => {
  const world = projectWorld(topology, countries, desktop);

  it('has a path for the contested borders and one for land without data', () => {
    expect(world.disputed.match(/M/g)!.length).toBeGreaterThanOrEqual(5);
    expect(world.noData).toMatch(/^M.*Z$/);
  });

  it('shows Western Sahara as land without data, not as a territory of another country', () => {
    expect(world.background).not.toContain(world.noData);
  });
});
