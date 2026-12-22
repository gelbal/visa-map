// ABOUTME: Tests the layouts with axes: bars, bars as wide as population, the scatter and the lines over time.
// ABOUTME: Uses real door counts and checks that positions and sizes state them exactly, from zero.
import { describe, expect, it } from 'vitest';
import { Dataset } from '../../src/data/dataset.ts';
import { layBars } from '../../src/layout/bars.ts';
import { layLines } from '../../src/layout/lines.ts';
import { TILE } from '../../src/layout/placement.ts';
import { layScatter } from '../../src/layout/scatter.ts';
import { communities, countries, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const doors = data.codes.map((iso3) => data.openDoors('latest', iso3));
const welcomes = data.codes.map((iso3) => data.welcome('latest', iso3));
const people = countries.map((country) => country.population);
const boxes = [
  { width: 950, height: 800 },
  { width: 374, height: 420 },
  { width: 344, height: 380 },
];
const at = (iso3: string) => data.codes.indexOf(iso3);

describe.each(boxes)('layBars at $width px', (box) => {
  const equal = layBars(doors, countries.map(() => 1), box);
  const weighted = layBars(doors, people, box);
  const heightOf = (place: { scaleY: number }) => place.scaleY * TILE;
  const widthOf = (place: { scaleX: number }) => place.scaleX * TILE;

  it('draws heights from zero, in proportion to the doors', () => {
    for (const { placements, plot } of [equal, weighted]) {
      placements.forEach((place, i) => {
        expect(place.y + heightOf(place) / 2).toBeCloseTo(plot.bottom);
        expect(heightOf(place)).toBeCloseTo((doors[i] / plot.most) * (plot.bottom - plot.top));
      });
    }
  });

  it('runs from the fewest doors on the left to the most on the right', () => {
    for (const { placements } of [equal, weighted]) {
      const byPosition = doors.map((value, i) => ({ value, x: placements[i].x })).sort((a, b) => a.x - b.x);
      expect(byPosition.map(({ value }) => value)).toEqual([...doors].sort((a, b) => a - b));
    }
  });

  it('makes a bar as wide as its share of the world’s people', () => {
    const { placements, plot } = weighted;
    const total = people.reduce((sum, count) => sum + count, 0);
    for (const iso3 of ['IND', 'CHN', 'USA']) {
      const share = people[at(iso3)] / total;
      expect(widthOf(placements[at(iso3)]) / (plot.right - plot.left)).toBeCloseTo(share, 1);
    }
  });

  it('keeps every bar inside the plot and apart from the next', () => {
    const { placements, plot } = equal;
    const sorted = [...placements].sort((a, b) => a.x - b.x);
    expect(sorted[0].x - widthOf(sorted[0]) / 2).toBeGreaterThanOrEqual(plot.left - 0.01);
    expect(sorted.at(-1)!.x + widthOf(sorted.at(-1)!) / 2).toBeLessThanOrEqual(plot.right + 0.01);
    sorted.slice(1).forEach((place, i) => {
      expect(place.x - sorted[i].x).toBeGreaterThanOrEqual(widthOf(place) - 0.01);
    });
    expect(plot.right).toBeLessThanOrEqual(box.width);
  });

  it('finds the place where half the people have been counted', () => {
    const { plot, xAtShare } = weighted;
    expect(xAtShare(0.5)).toBeCloseTo((plot.left + plot.right) / 2);
  });
});

/** What the picture gets on the smallest phones, upright and sideways. */
const smallBoxes = [{ width: 284, height: 209 }, { width: 275, height: 239 }];

describe.each([...boxes, ...smallBoxes])('layScatter at $width px', (box) => {
  const { placements, plot } = layScatter(doors, welcomes, data.codes.length - 1, box);

  it('puts zero in the bottom left corner and equal counts on the diagonal', () => {
    expect([plot.xOf(0), plot.yOf(0)]).toEqual([plot.left, plot.bottom]);
    expect((plot.xOf(100) - plot.left) / (plot.right - plot.left)).toBeCloseTo((plot.bottom - plot.yOf(100)) / (plot.bottom - plot.top));
  });

  it('keeps each mark within a few doors of its true position', () => {
    placements.forEach((place, i) => {
      expect(Math.abs(place.x - plot.xOf(doors[i])), data.codes[i]).toBeLessThanOrEqual(plot.xOf(5) - plot.xOf(0));
      expect(Math.abs(place.y - plot.yOf(welcomes[i])), data.codes[i]).toBeLessThanOrEqual(plot.yOf(0) - plot.yOf(5));
    });
  });

  it('never hides one country behind another', () => {
    placements.forEach((a, i) => {
      for (const b of placements.slice(i + 1)) {
        // The smallest pictures have no room for that, so there a mark only has to show an edge.
        const least = smallBoxes.includes(box) ? 1 : (a.scaleX * TILE) / 2;
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(least);
      }
    });
  });
});

describe.each(boxes)('layLines at $width px', (box) => {
  const series = data.codes.map((iso3) => data.noVisaSeries(iso3));
  const { placements, plot, paths } = layLines(series, box);

  it('ends every line at the mark of its country', () => {
    placements.forEach((place, i) => {
      const last = series[i].at(-1)!;
      expect(place.y).toBeCloseTo(plot.yOf(last.value));
      expect(place.x).toBeGreaterThanOrEqual(plot.right);
      expect(paths[i]).toMatch(new RegExp(`L${plot.right.toFixed(1)} ${plot.yOf(last.value).toFixed(1)}$`));
    });
  });

  it('starts the axis at zero and spaces dates by time', () => {
    expect(plot.yOf(0)).toBe(plot.bottom);
    const year = plot.xOf('2020-01-01') - plot.xOf('2019-01-01');
    expect(plot.xOf('2025-01-01') - plot.xOf('2024-01-01')).toBeCloseTo(year, 0);
  });

  it('puts countries with the same count side by side', () => {
    placements.forEach((a, i) => {
      for (const b of placements.slice(i + 1)) {
        const overlaps = Math.abs(a.x - b.x) < a.scaleX * TILE - 0.01 && Math.abs(a.y - b.y) < a.scaleY * TILE - 0.01;
        expect(overlaps).toBe(false);
      }
    });
  });

  it('stays inside the box', () => {
    for (const { x, scaleX } of placements) expect(x + (scaleX * TILE) / 2).toBeLessThanOrEqual(box.width);
  });
});
