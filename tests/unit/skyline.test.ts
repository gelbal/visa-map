// ABOUTME: Tests the bars of the first screen: three pictures of the same countries, all on one honest scale.
// ABOUTME: Runs on the real data, so every bar is the size that the reader sees.
import { describe, expect, it } from 'vitest';
import { palette } from '../../src/colour/palette.ts';
import { paintCountries } from '../../src/colour/paint.ts';
import { Dataset } from '../../src/data/dataset.ts';
import { rectOf } from '../../src/layout/drawing.ts';
import { laySkyline, pictures, SIDE, skylineFact, skylineScene } from '../../src/layout/skyline.ts';
import { LATEST } from '../../src/scene/scene.ts';
import { communities, countries, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const mostDoors = Math.max(...data.codes.map((iso3) => data.openDoors(LATEST, iso3)));
const rects = (picture: (typeof pictures)[number]) => laySkyline(picture, data).bars.map(rectOf);
const widthOf = ({ left, right }: { left: number; right: number }) => right - left;
const heightOf = ({ top, bottom }: { top: number; bottom: number }) => bottom - top;
const orderOf = (picture: (typeof pictures)[number]) => {
  const bars = laySkyline(picture, data).bars;
  return data.codes.toSorted((a, b) => bars[data.codes.indexOf(a)].x - bars[data.codes.indexOf(b)].x);
};

describe.each(pictures)('the picture %s', (picture) => {
  it('has a bar for every country, side by side from edge to edge', () => {
    const across = rects(picture).toSorted((a, b) => a.left - b.left);
    expect(across).toHaveLength(countries.length);
    expect(across[0].left).toBeCloseTo(0, 6);
    expect(across.at(-1)!.right).toBeLessThanOrEqual(SIDE + 1e-6);
    expect(across.at(-1)!.right).toBeGreaterThan(SIDE * 0.99);
    across.slice(1).forEach(({ left }, i) => expect(left).toBeGreaterThanOrEqual(across[i].right - 1e-6));
  });

  it('counts from zero, gives one door the same height as every other picture, and fills the plot with the most doors', () => {
    rects(picture).forEach((rect, i) => {
      expect(rect.bottom).toBeCloseTo(SIDE, 6);
      expect(heightOf(rect)).toBeCloseTo((data.openDoors(LATEST, data.codes[i]) / mostDoors) * SIDE, 6);
    });
  });
});

describe('the pictures', () => {
  it('stand in the same order until the groups, so a bar keeps its place while its width changes', () => {
    const order = orderOf('doors');
    const doors = order.map((iso3) => data.openDoors(LATEST, iso3));
    expect(doors).toEqual(doors.toSorted((a, b) => a - b));
    expect(orderOf('people')).toEqual(order);
  });

  it('are as wide as the populations in the picture of the people, and equally wide in the others', () => {
    const everybody = countries.reduce((sum, { population }) => sum + population, 0);
    rects('people').forEach((rect, i) => expect(widthOf(rect) / SIDE).toBeCloseTo(countries[i].population / everybody, 6));
    for (const picture of ['doors', 'groups'] as const) {
      const widths = rects(picture).map(widthOf);
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1e-6);
    }
  });

  it('keep every group together, from few doors to many, with a clear space before the next', () => {
    const order = orderOf('groups');
    const { groups, ungrouped } = data.communities(LATEST)!;
    const bars = rects('groups');
    let from = 0;
    for (const members of [...groups.map((group) => group.members), ungrouped]) {
      const block = order.slice(from, from + members.length);
      expect(block.toSorted()).toEqual(members.toSorted());
      const doors = block.map((iso3) => data.openDoors(LATEST, iso3));
      expect(doors).toEqual(doors.toSorted((a, b) => a - b));
      from += members.length;
      if (from === order.length) continue;
      const [last, next] = [order[from - 1], order[from]].map((iso3) => bars[data.codes.indexOf(iso3)]);
      expect(next.left - last.right).toBeGreaterThan(2 * widthOf(last));
    }
  });

  it('are painted by their doors or by their group, and the reader is orange in all of them', () => {
    for (const picture of pictures) {
      const fills = paintCountries(skylineScene(picture, 'KEN'), data).map(({ fill }) => fill);
      expect(fills.filter((fill) => fill === palette.selected)).toHaveLength(1);
      expect(fills[data.codes.indexOf('KEN')]).toBe(palette.selected);
    }
    const fillOf = (picture: (typeof pictures)[number], iso3: string) => paintCountries(skylineScene(picture, 'KEN'), data)[data.codes.indexOf(iso3)].fill;
    expect(fillOf('doors', 'BDI')).toBe(palette.open[0]);
    expect(fillOf('doors', 'USA')).toBe(palette.open.at(-1));
    expect(fillOf('people', 'USA')).toBe(palette.open.at(-1));
    expect(fillOf('groups', 'DEU')).toBe(palette.communities.west);
  });

  it('know the name of every group, and the room from its first bar to the next group', () => {
    for (const picture of ['doors', 'people'] as const) expect(laySkyline(picture, data).groups).toEqual([]);
    const { bars, groups } = laySkyline('groups', data);
    expect(groups.map(({ name }) => name)).toEqual(['Europe', 'Africa and Caribbean', 'Asia', 'West Africa']);
    data.communities(LATEST)!.groups.forEach(({ members }, i) => {
      const first = Math.min(...members.map((iso3) => rectOf(bars[data.codes.indexOf(iso3)]).left));
      expect(groups[i].left).toBeCloseTo(first, 6);
      expect(groups[i].right).toBeCloseTo(groups[i + 1]?.left ?? SIDE, 6);
    });
  });

  it('say with every bar how many doors it opens, and what else the picture shows', () => {
    const doors = `opens ${data.openDoors(LATEST, 'TUR')} doors`;
    expect(skylineFact('doors', 'TUR', data)).toBe(doors);
    expect(skylineFact('people', 'TUR', data)).toMatch(new RegExp(`^${doors}, [\\d.]+ million people$`));
    expect(skylineFact('groups', 'TUR', data)).toBe(`${doors}, in the Asia group`);
    expect(skylineFact('groups', data.communities(LATEST)!.ungrouped[0], data)).toMatch(/^opens \d+ doors?, in no group$/);
  });
});
