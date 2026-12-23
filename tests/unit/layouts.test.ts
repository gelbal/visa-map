// ABOUTME: Tests where each layout puts the countries inside the box it is given.
// ABOUTME: Checks for overlaps, overflow and stable order at desktop and phone sizes.
import { describe, expect, it } from 'vitest';
import { packGroups } from '../../src/layout/groups.ts';
import { LINE_HEIGHT } from '../../src/layout/labels.ts';
import { TILE, toTransform, type Placement } from '../../src/layout/placement.ts';
import { layTiles, type TileGrid } from '../../src/layout/tiles.ts';
import { countries } from './real-data.ts';

const boxes = [
  { width: 1000, height: 760 },
  { width: 390, height: 400 },
  { width: 360, height: 300 },
];
const side = (placement: Placement) => placement.scaleX * TILE;

function expectInsideAndApart(placements: Placement[], box: { width: number; height: number }) {
  for (const place of placements) {
    const half = side(place) / 2;
    expect(place.x - half).toBeGreaterThanOrEqual(-0.01);
    expect(place.y - half).toBeGreaterThanOrEqual(-0.01);
    expect(place.x + half).toBeLessThanOrEqual(box.width + 0.01);
    expect(place.y + half).toBeLessThanOrEqual(box.height + 0.01);
  }
  placements.forEach((a, i) => {
    for (const b of placements.slice(i + 1)) {
      const apart = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
      expect(apart).toBeGreaterThanOrEqual(side(a));
    }
  });
}

describe('packGroups', () => {
  const sizes = [1, 71, 34, 5, 30, 58];
  const groups = sizes.map((size, g) => ({
    text: `Group number ${g}`,
    members: Array.from({ length: size }, (_, i) => `${g}-${i}`),
  }));

  it.each(boxes)('fits every tile into $width x $height without overlap', (box) => {
    const { places } = packGroups(groups, box);
    expect(places.size).toBe(countries.length);
    expectInsideAndApart([...places.values()], box);
  });

  it.each(boxes)('keeps tiles large enough to see and tap around at $width x $height', (box) => {
    const { places } = packGroups(groups, box);
    expect(side(places.get('0-0')!)).toBeGreaterThan(12);
  });

  it.each(boxes)('puts one label above each group at $width x $height', (box) => {
    const { places, labels } = packGroups(groups, box);
    expect(labels.map(({ text, count }) => [text, count])).toEqual(groups.map(({ text, members }) => [text, members.length]));
    groups.forEach(({ members }, g) => {
      const top = Math.min(...members.map((code) => places.get(code)!.y));
      expect(labels[g].y).toBeLessThan(top);
    });
  });

  it.each(boxes)('reads down one column and then the next at $width x $height', (box) => {
    const { labels } = packGroups(groups, box);
    labels.slice(1).forEach((label, i) => {
      const above = labels[i];
      expect(label.x > above.x || (label.x === above.x && label.y > above.y)).toBe(true);
    });
  });

  it('still places everyone when the box is far too small', () => {
    const { places } = packGroups(groups, { width: 320, height: 20 });
    expect(places.size).toBe(countries.length);
    expect(side(places.get('0-0')!)).toBeGreaterThan(4);
  });

  it('gives long labels a column wide enough for them', () => {
    const wordy = groups.map((group) => ({ ...group, text: 'Southern Africa, the Caribbean and the Pacific' }));
    const { labels } = packGroups(wordy, boxes[1]);
    expect(new Set(labels.map((label) => label.x)).size).toBe(1);
  });

  it('breaks a long label into lines when the tiles need a second column, and shortens it only when that is not enough', () => {
    const wordy = groups.map((group, g) => (g === 1 ? { ...group, text: 'Southern Africa and Caribbean group', shortText: 'Southern Africa and Caribbean', colour: '#123456' } : group));
    const box = { width: 280, height: 170 };
    const { places, labels, labelSize } = packGroups(wordy, box);
    expectInsideAndApart([...places.values()], box);
    expect(labels[1].lines.join(' ')).toBe('Southern Africa and Caribbean group');
    expect(labels[1].lines).toHaveLength(3);
    expect(labels[0].lines).toEqual(['Group number 0']);
    expect(labelSize).toBeGreaterThan(13);
    const last = labels[1].y + 2 * labelSize * LINE_HEIGHT;
    const own = [...places].filter(([code]) => code.startsWith('1-')).map(([, place]) => place.y - side(place) / 2);
    expect(Math.min(...own)).toBeGreaterThan(last);

    const lower = { width: 280, height: 120 };
    const small = packGroups(wordy, lower);
    expectInsideAndApart([...small.places.values()], lower);
    expect(small.labels[1].lines.join(' ')).toBe('Southern Africa and Caribbean');
  });
});

describe('layTiles', () => {
  const grid: TileGrid = { CAN: [0, 0], USA: [0, 1], FRA: [5, 1], AUS: [9, 6] };

  it.each(boxes)('fits the grid into $width x $height', (box) => {
    expectInsideAndApart(layTiles(Object.keys(grid), grid, box), box);
  });

  it('fails loudly when a country has no tile', () => {
    expect(() => layTiles(['XXX'], grid, boxes[0])).toThrow('XXX');
  });
});

describe('toTransform', () => {
  it('writes short numbers, so equal places give equal markup', () => {
    const place = { x: 61.26923076923077, y: 156, scaleX: 1 / 3, scaleY: 1 / 3, tileness: 1, asDot: true };
    expect(toTransform(place)).toBe('translate(61.27 156) scale(0.3333)');
  });
});
