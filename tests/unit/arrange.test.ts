// ABOUTME: Tests that every scene layout places every country, on real data at desktop and phone sizes.
// ABOUTME: Also tests the words that go with each country and finding countries by pointer and arrow key.
import { describe, expect, it } from 'vitest';
import { doorBands, inkOn, palette } from '../../src/colour/palette.ts';
import { legendFor } from '../../src/colour/legend.ts';
import { factAbout, groupName, ruleInWords, sceneTitle } from '../../src/data/facts.ts';
import { Dataset } from '../../src/data/dataset.ts';
import { projectWorld } from '../../src/geometry/world.ts';
import { arrange, blendArrangements, fitLegend, legendHeight, legendRoom } from '../../src/layout/arrange.ts';
import { highlightLine } from '../../src/layout/chart-pictures.ts';
import { pin, rectOf, rectOfWords } from '../../src/layout/drawing.ts';
import { overlap, type Rect } from '../../src/layout/labels.ts';
import { ABSENT, isPresent, TILE } from '../../src/layout/placement.ts';
import { barAt, nearest, nearestLine, nextBar, nextInDirection, nextNamed } from '../../src/layout/pointing.ts';
import { doorExamples, FLIPPED_HOST, SCHENGEN_HOST } from '../../src/scene/examples.ts';
import { isLit, layouts, sceneFor, type Scene } from '../../src/scene/scene.ts';
import { steps } from '../../src/scene/steps.ts';
import { canShow, settle } from '../../src/scene/support.ts';
import { communities, countries, findings, matrices, meta, topology } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
/** A desktop, two phones, and a phone held sideways. */
const boxes = [{ width: 950, height: 800 }, { width: 354, height: 440 }, { width: 324, height: 330 }, { width: 370, height: 290 }, { width: 314, height: 280 }, { width: 279, height: 240 }];
const worlds = boxes.map((box) => projectWorld(topology, countries, { width: box.width, height: Math.round(box.width / 2) }));
const scene = (change: Partial<Scene>): Scene => settle(sceneFor('TUR', { other: 'KEN', ...change }), data);
// Afghanistan is in no group and admits nobody; every door is answered for Germany and by Kenya; Palestine admits
// far more passports than admit its own.
const passports = ['AFG', 'DEU', 'KEN', 'PSE', 'TUR', 'USA'];

describe.each(boxes)('arrange at $width px', (box) => {
  const world = worlds[boxes.indexOf(box)];

  it.each(layouts)('places every country in "%s"', (layout) => {
    const colour = layout === 'by-comparison' ? 'comparison' : 'access';
    const { placements } = arrange(scene({ layout, colour }), data, world, box);
    expect(placements).toHaveLength(countries.length);
    for (const { x, y } of placements) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(box.width);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(box.height);
    }
  });

  it('counts every country it shows once in the group headings', () => {
    for (const layout of ['by-access', 'by-relation', 'by-comparison', 'by-community', 'by-region'] as const) {
      const { words, placements } = arrange(scene({ layout, colour: layout === 'by-comparison' ? 'comparison' : 'access' }), data, world, box);
      const headings = words.filter(({ kind }) => kind === 'group');
      expect(headings.reduce((sum, { count }) => sum + (count ?? 0), 0), layout).toBe(placements.filter(isPresent).length);
    }
  });

  it('fits every group heading in the width', () => {
    for (const layout of ['by-access', 'by-relation', 'by-community', 'by-region'] as const) {
      const { words } = arrange(scene({ layout }), data, world, box);
      for (const heading of words.filter(({ kind }) => kind === 'group')) {
        expect(rectOfWords(heading).right, heading.text).toBeLessThanOrEqual(box.width);
      }
    }
  });

  it.each(passports)('names the lines over time from the highest count down, and writes nothing on them, for %s', (reader) => {
    const { words, under } = arrange(steps.find(({ id }) => id === 'over-time')!.scene(reader, data), data, world, box);
    const counts = words.filter(({ kind }) => kind === 'name').toSorted((a, b) => a.y - b.y)
      .map(({ text }) => Number(text.match(/\d+$/)?.[0])).filter(Number.isFinite);
    expect(counts).toEqual(counts.toSorted((a, b) => b - a));
    const points = under.filter(({ kind }) => kind.endsWith('line')).flatMap(({ d }) => d.slice(1).split('L').map((point) => point.split(' ').map(Number)));
    const [across, up] = [points.map(([x]) => x), points.map(([, y]) => y)];
    const lines = { left: Math.min(...across), right: Math.max(...across), top: Math.min(...up), bottom: Math.max(...up) };
    words.forEach((word, i) => {
      expect(overlap(inside(rectOfWords(word)), lines), word.text).toBe(false);
      for (const other of words.slice(i + 1)) {
        expect(overlap(inside(rectOfWords(word)), inside(rectOfWords(other))), `${word.text} and ${other.text}`).toBe(false);
      }
    });
  });

  it.each(passports)('has a complete picture for %s at every step', (reader) => {
    for (const step of steps) {
      const { placements, words, bottom } = arrange(settle(step.scene(reader, data), data), data, world, box);
      expect(placements.filter(Boolean), step.id).toHaveLength(countries.length);
      expect(bottom, step.id).toBeLessThanOrEqual(box.height + 0.01);
      for (const { text } of words) expect(text, step.id).not.toMatch(/undefined|NaN|\bwest\b/);
    }
  });

  it.each(passports)('keeps names off the data and off each other for %s', (reader) => {
    for (const id of ['passports-ranked', 'people-ranked', 'schengen', 'ranking-flips', 'both-directions', 'two-doors', 'over-time']) {
      const step = steps.find((candidate) => candidate.id === id)!;
      const scene = step.scene(reader, data);
      const { placements, words, bottom } = arrange(scene, data, world, box);
      const marks = placements.map(rectOf).filter((_, i) => isLit(data.codes[i], scene));
      const names = words.filter(({ kind }) => kind === 'name').map((name) => ({ text: name.text, ...inside(rectOfWords(name)) }));
      const others = words.filter(({ kind }) => kind !== 'name');
      for (const { text, bottom: lowest } of names) expect(lowest, `${id}: ${text} in the legend`).toBeLessThanOrEqual(bottom + 1);
      for (const name of names) {
        for (const word of others) expect(overlap(name, inside(rectOfWords(word))), `${id}: ${name.text} and ${word.text}`).toBe(false);
      }
      names.forEach((name, i) => {
        for (const mark of marks) expect(overlap(name, mark), `${id}: ${name.text}`).toBe(false);
        for (const other of names.slice(i + 1)) expect(overlap(name, other), `${id}: ${name.text} and ${other.text}`).toBe(false);
        expect(name.right, `${id}: ${name.text}`).toBeLessThanOrEqual(box.width + 1);
      });
    }
  });

  it('names the lines that the story is about for every reader', () => {
    const step = steps.find(({ id }) => id === 'over-time')!;
    const [climber, faller] = ['biggest-climber', 'biggest-faller'].map((id) => (findings[id].detail as { ranking: { iso3: string }[] }).ranking[0].iso3);
    const isNamed = (iso3: string, written: string) => written.includes(`${data.country(iso3).name} ${data.noVisaSeries(iso3).at(-1)!.value}`);
    const incomplete = data.codes.filter((reader) => {
      const { words } = arrange(step.scene(reader, data), data, world, box);
      const written = words.filter(({ kind }) => kind === 'name').map(({ text }) => text).join(' ');
      expect(isNamed(reader, written), reader).toBe(true);
      return ![climber, faller].every((iso3) => isNamed(iso3, written));
    });
    // The smallest screens have no room beside the few passports with a very long name.
    expect(incomplete.length, incomplete.join()).toBeLessThanOrEqual(box.width < 354 || box.height < 330 ? 2 : 0);
  }, 20_000);

  it('points every example arrow from the passport to the country that lets it in', () => {
    const step = steps.find(({ id }) => id === 'two-doors')!;
    for (const reader of data.codes) {
      const { over, placements } = arrange(step.scene(reader, data), data, world, box);
      const at = (iso3: string) => placements[data.codes.indexOf(iso3)];
      const links = over.filter(({ kind }) => kind === 'link').map(({ d }) => d);
      doorExamples(reader, data).forEach(({ iso3, relation }, i) => {
        const [ahead, across] = [at(iso3).x - at(reader).x, at(iso3).y - at(reader).y];
        const [curve, ...heads] = links[i].slice(1).split('M').map((part) => part.split(/[QL ]/).map(Number));
        const forward = (dx: number, dy: number) => dx * ahead + dy * across;
        expect(forward(curve[4] - curve[0], curve[5] - curve[1]), `${reader} to ${iso3}`).toBeGreaterThan(0);
        expect(Math.hypot(curve[4] - curve[0], curve[5] - curve[1]), `${reader} to ${iso3}`).toBeGreaterThan(5);
        const ways = heads.map(([x1, y1, x, y, x2, y2]) => Math.sign(forward(x - (x1 + x2) / 2, y - (y1 + y2) / 2)));
        expect(ways, `${reader} to ${iso3}`).toEqual({ both: [1, -1], out: [1], in: [-1] }[relation]);
      });
    }
  });

  it('names every group beside the matrix, apart from each other and off the grid', () => {
    for (const { id: snapshot } of meta.snapshots.filter(({ id }) => canShow(scene({ layout: 'matrix', colour: 'community' }), id, data))) {
      const { words, over, matrix } = arrange(scene({ layout: 'matrix', colour: 'community', snapshot }), data, world, box);
      const names = words.filter(({ kind }) => kind === 'name');
      for (const { id } of data.communities(snapshot)!.groups) expect(names.map(({ text }) => text).join(' ')).toContain(groupName(id));
      names.map(rectOfWords).forEach((name, i, all) => {
        for (const other of all.slice(i + 1)) expect(overlap(inside(name), inside(other)), snapshot).toBe(false);
        expect(name.left, snapshot).toBeGreaterThanOrEqual(0);
        expect(name.right, snapshot).toBeLessThan(matrix!.left);
        expect(name.top, snapshot).toBeGreaterThanOrEqual(0);
        expect(name.bottom, snapshot).toBeLessThanOrEqual(matrix!.top + matrix!.side + 1);
      });

      const { starts, blocks, cell, top } = matrix!;
      const leaderEnds = over.filter(({ kind }) => kind === 'leader').map(({ d }) => Number(d.split(/[ ,L]/).at(-1)));
      const lines = names.map(rectOfWords);
      blocks.forEach(({ first, count }, i) => {
        const middle = top + (starts[first] + starts[first + count - 1] + cell) / 2;
        const isBeside = lines.some((line) => line.top - 7 <= middle && middle <= line.bottom + 7);
        expect(isBeside || leaderEnds.some((end) => Math.abs(end - middle) < 1), `${snapshot}: block ${i}`).toBe(true);
      });
    }
  });

  it('keeps the groups of every year inside the picture', () => {
    for (const { id: snapshot } of meta.snapshots) {
      for (const colour of ['community', 'relation', 'access'] as const) {
        const { words, placements } = arrange(scene({ layout: 'by-community', colour, snapshot }), data, world, box);
        const lowest = Math.max(...placements.map((place) => rectOf(place).bottom), ...words.map((word) => rectOfWords(word).bottom));
        expect(lowest, `${colour} in ${snapshot}`).toBeLessThanOrEqual(box.height);
      }
    }
  });

  it('leaves room under the picture for every line of the legend', () => {
    for (const { id, scene: sceneOf } of steps) {
      const view = sceneOf('TUR', data);
      const { bottom } = arrange(view, data, world, box);
      expect(bottom + fitLegend(legendFor(view, data), box).height, id).toBeLessThanOrEqual(box.height + 1);
    }
  });

  it('keeps every bar in its place when Togo takes over from Schengen', () => {
    const placed = (id: string) => arrange(steps.find((step) => step.id === id)!.scene('TUR', data), data, world, box).placements;
    expect(placed('ranking-flips')).toEqual(placed('schengen'));
  });

  it.each(passports)('names the reader in every chart for %s', (reader) => {
    for (const id of ['passports-ranked', 'people-ranked', 'schengen', 'ranking-flips', 'both-directions', 'over-time']) {
      const step = steps.find((candidate) => candidate.id === id)!;
      const { words } = arrange(step.scene(reader, data), data, world, box);
      const [firstWord] = data.country(reader).name.split(' ');
      expect(words.filter(({ kind, text }) => kind === 'name' && text.startsWith(firstWord)).length, id).toBeGreaterThan(0);
    }
  });
});

/** Touching is allowed, and widths are estimates. */
const inside = ({ left, right, top, bottom }: Rect): Rect => ({ left: left + 1, right: right - 1, top: top + 1, bottom: bottom - 1 });

/** What the picture gets at 320 by 454 and 568 by 320 pixels, and in a desktop window that is enlarged four times. */
describe.each([{ width: 284, height: 209 }, { width: 275, height: 239 }, { width: 288, height: 190 }])('a small picture of $width by $height px', (box) => {
  const isInside = ({ left, right, top, bottom }: Rect) => left >= -1 && right <= box.width + 1 && top >= -1 && bottom <= box.height + 1;
  const world = projectWorld(topology, countries, { width: box.width, height: Math.min(box.height - legendRoom(box), Math.round(box.width / 2)) });

  it('keeps the whole world on the map, however long the names in the legend are', () => {
    for (const [reader, other] of [['NLD', 'BIH'], ['VCT', 'CAF'], ['TUR', 'AFG'], ['CAF', 'VCT']]) {
      const view = settle(sceneFor(reader, { colour: 'comparison', other }), data);
      const { placements, bottom } = arrange(view, data, world, box);
      const outside = data.codes.filter((_, i) => placements[i].x < 0 || placements[i].x > box.width || placements[i].y < 0 || placements[i].y > bottom);
      expect(outside, `${reader} and ${other}`).toEqual([]);
      expect(bottom + fitLegend(legendFor(view, data), box).height).toBeLessThanOrEqual(box.height);
    }
  });

  it('counts the lines of a legend entry that is too long for one', () => {
    const heightOf = (text: string) => legendHeight({ entries: [{ text, colour: palette.relation.out }] }, { ...box, textScale: 1.5 });
    expect(heightOf('Open to Saint Vincent and the Grenadines only')).toBeGreaterThan(heightOf('Open to both') + 25);
  });

  it('has room for every country in every list and every year', () => {
    for (const { id: snapshot } of meta.snapshots) {
      for (const layout of ['by-access', 'by-relation', 'by-comparison', 'by-community', 'by-region'] as const) {
        for (const reader of ['TUR', 'AFG', 'DEU', 'ISR']) {
          const view = settle(sceneFor(reader, { layout, colour: layout === 'by-comparison' ? 'comparison' : 'access', other: 'KEN', snapshot }), data);
          const { placements } = arrange(view, data, world, box);
          const outside = data.codes.filter((_, i) => isPresent(placements[i]) && !isInside(rectOf(placements[i])));
          expect(outside, `${layout} for ${reader} in ${snapshot}`).toEqual([]);
        }
      }
    }
  });

  it('says on every group what matters most about it', () => {
    if (box.height < 200) return;
    for (const reader of data.codes) {
      const details = (id: string) => arrange(steps.find((step) => step.id === id)!.scene(reader, data), data, world, box)
        .words.filter(({ kind }) => kind === 'detail').map(({ text }) => text).join(' ');
      expect(details('groups'), reader).toMatch(/42 in Europe.*25 in Africa.*34 in Asia.*14 in West Africa/);
      expect(details('between-groups').match(/both ways/g), reader).toHaveLength(5);
    }
  });

  it('says what the rows, columns and figures of the grid are', () => {
    const view = settle(sceneFor('TUR', { layout: 'matrix', colour: 'community' }), data);
    const { words, matrix } = arrange(view, data, world, box);
    expect(matrix!.cell).toBeGreaterThan(0);
    const captions = words.filter(({ kind }) => kind === 'tick');
    expect(captions.map(({ text }) => text)).toEqual(['Passport', 'Place to enter, % open']);
    for (const caption of captions) {
      expect(isInside(rectOfWords(caption)), caption.text).toBe(true);
      // The colours of the groups stand along the top of the grid, see MatrixCells.svelte.
      expect(rectOfWords(caption).bottom, caption.text).toBeLessThan(matrix!.top - 10);
    }
  });
});

/** The explorer on phones of 320, 360 and 390 pixels, with usual and with larger text. */
describe.each([
  { width: 284, height: 264, textScale: 1 }, { width: 266, height: 197, textScale: 1.5 }, { width: 306, height: 266, textScale: 1.5 },
  { width: 336, height: 279, textScale: 1.5 }, { width: 376, height: 330, textScale: 1.5 },
])('a picture of $width by $height px with text of $textScale times the usual size', (box) => {
  const world = projectWorld(topology, countries, { width: box.width, height: Math.min(box.height - legendRoom(box), Math.round(box.width / 2)) });
  const views = meta.snapshots.filter(({ id }) => data.communities(id)).flatMap(({ id: snapshot }) => (
    (['tiles', 'map', 'by-community'] as const).flatMap((layout) => (['community', 'access', 'relation'] as const).map((colour) => ({ layout, colour, snapshot })))
  ));

  it.each(views)('keeps room for the countries and the legend: $layout by $colour in $snapshot', (change) => {
    const view = settle(sceneFor('TUR', change), data);
    const legend = fitLegend(legendFor(view, data), box);
    const { placements, bottom } = arrange(view, data, world, box);
    expect(legend.height).toBeLessThanOrEqual(box.height * 0.6);
    const lowest = Math.max(...placements.map((place) => rectOf(place).bottom));
    expect(lowest).toBeGreaterThan(50);
    expect(lowest).toBeLessThanOrEqual(bottom + 1);
    expect(bottom + legend.height).toBeLessThanOrEqual(box.height + 1);
  });
});

describe('the names beside the grid of all rules', () => {
  // The low pictures are in a window that is enlarged four times. Seven names do not fit there, so 2024 is left out: its letters are smaller, but large on the screen.
  const years = meta.snapshots.map(({ id }) => id).filter((id) => data.communities(id));
  it.each([[284, 264, years], [306, 266, years], [354, 440, years], [288, 190, ['latest']], [304, 190, ['2023', '2025', 'latest']]] as const)('can be read at %i by %i pixels', (width, height, snapshots) => {
    for (const snapshot of snapshots) {
      const box = { width, height };
      const world = projectWorld(topology, countries, { width, height: 100 });
      const { words } = arrange(settle(sceneFor('TUR', { layout: 'matrix', colour: 'community', snapshot }), data), data, world, box);
      const smallest = Math.min(...words.filter(({ kind }) => kind === 'name').map(({ size }) => size));
      expect(smallest, snapshot).toBeGreaterThanOrEqual(11);
    }
  });
});

describe('a group heading', () => {
  const headings = (box: { width: number; height: number }, id: string) => {
    const world = projectWorld(topology, countries, { width: box.width, height: Math.round(box.width / 2) });
    return arrange(steps.find((step) => step.id === id)!.scene('TUR', data), data, world, box).words.filter(({ kind }) => kind === 'group').map(({ text }) => text).join(' ');
  };

  it.each(['groups', 'between-groups'])('says that it counts a group, not a continent, on the smallest phone in "%s"', (id) => {
    expect(headings({ width: 284, height: 264 }, id)).toBe('Europe group Africa and Caribbean group Asia group West Africa group In no group');
  });
});

describe('the tiles of the groups on a phone', () => {
  // The space for the picture on phones of 320, 360, 375, 393, 412 and 430 pixels, below the bars of the browser.
  it.each([[284, 264], [324, 306], [339, 256], [357, 317], [374, 340], [394, 364]])('grow with the screen at %i by %i pixels', (width, height) => {
    const world = projectWorld(topology, countries, { width, height: Math.round(width / 2) });
    for (const id of ['groups', 'between-groups']) {
      const { placements } = arrange(steps.find((step) => step.id === id)!.scene('TUR', data), data, world, { width, height });
      expect(Math.min(...placements.map(({ scaleX }) => scaleX * TILE)), id).toBeGreaterThan(width * 0.03);
    }
  });
});

describe('a heading in several lines', () => {
  it('has its colour before the first line and its number after the last', () => {
    const box = { width: 284, height: 264 };
    const world = projectWorld(topology, countries, { width: box.width, height: 142 });
    const { words } = arrange(steps.find(({ id }) => id === 'between-groups')!.scene('TUR', data), data, world, box);
    const headings = words.filter(({ kind }) => kind === 'group');
    const first = headings.findIndex(({ text }) => text.startsWith('Africa and'));
    const last = headings.findIndex(({ text }, i) => i >= first && text.endsWith('group'));
    const lines = headings.slice(first, last + 1);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.map(({ count }) => count)).toEqual([...lines.slice(1).map(() => undefined), 49]);
    expect(lines.map(({ swatch }) => swatch)).toEqual([palette.communities.commonwealth, ...lines.slice(1).map(() => undefined)]);
  });
});

describe('fitLegend', () => {
  const groups = (box: Parameters<typeof fitLegend>[1]) => fitLegend(legendFor(scene({ layout: 'tiles', colour: 'community' }), data), box);
  const texts = (box: Parameters<typeof fitLegend>[1]) => groups(box).entries.map(({ text }) => text);

  it('keeps the whole names and the size of the letters where there is room', () => {
    expect(texts({ width: 950, height: 800, textScale: 1.3 })[1]).toBe('Africa and Caribbean group');
    expect(groups({ width: 950, height: 800, textScale: 1.3 }).scale).toBe(1.3);
    expect(groups({ width: 950, height: 800, textScale: 2 }).scale).toBe(1.5);
  });

  it('shortens the names first, and only then makes the letters smaller', () => {
    const small = groups({ width: 306, height: 266, textScale: 1.5 });
    expect(small.entries[1].text).toBe('Africa and Caribbean');
    expect(groups({ width: 266, height: 197, textScale: 1.5 }).scale).toBeLessThan(small.scale + 0.001);
    expect(groups({ width: 266, height: 197, textScale: 1.5 }).scale).toBeGreaterThanOrEqual(1);
  });
});

describe('arrange', () => {
  const [box] = boxes;
  const [world] = worlds;

  it('leaves the country a list is about out of the list, because the words beside it name that country', () => {
    const missing = (change: Partial<Scene>) =>
      arrange(sceneFor('TUR', change), data, world, box).placements.flatMap((place, i) => (isPresent(place) ? [] : [data.codes[i]]));
    expect(missing({ layout: 'by-access', colour: 'access' })).toEqual(['TUR']);
    expect(missing({ layout: 'by-relation', colour: 'relation', subject: 'KEN' })).toEqual(['KEN']);
    expect(missing({ layout: 'by-comparison', colour: 'comparison', other: 'AFG' })).toEqual(['AFG', 'TUR']);
    for (const layout of ['map', 'tiles', 'by-community', 'by-region', 'by-doors', 'by-year', 'matrix'] as const) {
      expect(missing({ layout }), layout).toEqual([]);
    }
  });

  it('keeps a heading for a relation that nobody is in', () => {
    const { words } = arrange(sceneFor('DEU', { layout: 'by-relation' }), data, world, box);
    const headings = words.filter(({ kind }) => kind === 'group');
    expect(headings.map(({ text }) => text)).toEqual(['Open both ways', 'Open to you only', 'Open to them only', 'Closed both ways']);
    expect(headings[2].count).toBe(0);
  });

  it('says how many doors half of all countries and half of all people have, as the findings do', () => {
    const { words } = arrange(scene({ layout: 'by-people' }), data, world, box);
    const notes = words.filter(({ kind }) => kind === 'note').map(({ text }) => text);
    expect(notes).toEqual([
      'Half of all countries', `${findings['median-passport'].value} doors or fewer`,
      'Half of all people', `${findings['typical-person-passport'].value} doors or fewer`,
    ]);
  });

  it('says how many doors the passports on each side of a door open, as the findings do', () => {
    const notes = (id: string) => {
      const { words } = arrange(steps.find((step) => step.id === id)!.scene('KEN', data), data, world, box);
      return words.filter(({ kind }) => kind === 'note').map(({ text }) => text);
    };
    const { flipped } = findings['flipped-hosts'].detail as { flipped: { iso3: string; letIn: number; keptOut: number }[] };
    expect(notes('ranking-flips')).toEqual([
      'Half of those let in', `${flipped[0].letIn} doors or fewer`, 'Half of those not let in', `${flipped[0].keptOut} doors or fewer`,
    ]);
    const { withSchengen, without } = (findings['schengen-doors'].detail as { halfway: { withSchengen: number; without: number } }).halfway;
    expect(notes('schengen')).toEqual([
      'Half of those not let in', `${without} doors or fewer`, 'Half of those let in', `${withSchengen} doors or fewer`,
    ]);
  });

  it('draws one line where a country lets in everybody, or nobody', () => {
    for (const [subject, note] of [['KEN', 'Half of those let in'], ['AFG', 'Half of those not let in']]) {
      const { words } = arrange(scene({ layout: 'by-doors', colour: 'admission', subject }), data, world, box);
      expect(words.filter(({ kind }) => kind === 'note').map(({ text }) => text)).toEqual([note, expect.stringMatching(/^\d+ doors or fewer$/)]);
    }
  });

  it('names many countries on a map of one region, inside the country where the name fits', () => {
    const { words, placements, over } = arrange(scene({ colour: 'community', focus: 'middle-east' }), data, world, box);
    const names = words.filter(({ kind }) => kind === 'name').map(({ text }) => text);
    expect(names.length).toBeGreaterThan(8);
    expect(names).toEqual(expect.arrayContaining(['Türkiye', 'Iran', 'Saudi Arabia', 'Egypt']));
    const iran = rectOfWords(words.find(({ text }) => text === 'Iran')!);
    const { x } = placements[data.codes.indexOf('IRN')];
    expect(Math.abs((iran.left + iran.right) / 2 - x)).toBeLessThan(2);

    // Armenia has no room for its name, so a pin says which country the name beside it belongs to.
    const pins = over.filter(({ kind }) => kind === 'pin').map(({ d }) => d);
    const pinOn = (iso3: string) => pin(placements[data.codes.indexOf(iso3)]);
    expect(names).toEqual(expect.arrayContaining(['Armenia', 'Bahrain']));
    expect(pins).toContain(pinOn('ARM'));
    expect(pins).not.toContain(pinOn('IRN'));
    expect(pins).not.toContain(pinOn('BHR'));
  });

  it('marks the country that is meant when its name stands on a neighbour', () => {
    const { words, placements, over } = arrange(sceneFor('NLD', { colour: 'access' }), data, world, box);
    const egypt = placements[data.codes.indexOf('EGY')];
    const name = rectOfWords(words.find(({ text }) => text === 'Egypt')!);
    const isOnEgypt = name.left < egypt.x && egypt.x < name.right && name.top < egypt.y && egypt.y < name.bottom;
    expect(isOnEgypt || over.some(({ kind, d }) => kind === 'pin' && d === pin(egypt))).toBe(true);
  });

  it('counts the relations of every group in words', () => {
    const { words } = arrange(scene({ layout: 'by-community', colour: 'relation' }), data, world, box);
    const details = words.filter(({ kind }) => kind === 'detail').map(({ text }) => text).join(' ');
    const counted = [...details.matchAll(/(\d+) /g)].reduce((sum, [, count]) => sum + Number(count), 0);
    expect(counted).toBe(countries.length - 1);
  });

  it('keeps every name off the arrows', () => {
    const onArrow = (d: string) => {
      const [x0, y0, x1, y1, x2, y2] = d.match(/^M(\S+) (\S+)Q(\S+) (\S+) (\S+) (\S+?)(?=M|$)/)!.slice(1).map(Number);
      return Array.from({ length: 41 }, (_, i) => i / 40).map((t) => ({
        x: (1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t ** 2 * x2,
        y: (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t ** 2 * y2,
      }));
    };
    for (const reader of data.codes) {
      const { over, words } = arrange(steps.find(({ id }) => id === 'two-doors')!.scene(reader, data), data, world, box);
      const points = over.filter(({ kind }) => kind === 'link').flatMap(({ d }) => onArrow(d));
      for (const word of words) {
        const { left, right, top, bottom } = rectOfWords(word);
        expect(points.some(({ x, y }) => x > left && x < right && y > top && y < bottom), `${reader}: ${word.text}`).toBe(false);
      }
      expect(words.map(({ text }) => text), reader).toContain(data.country(reader).name);
    }
  });

  it('never lets names under the groups shrink the tiles below eight pixels', () => {
    const { words, placements } = arrange(scene({ layout: 'by-community', colour: 'community', spotlight: data.openDoorsOf('latest', 'TUR') }), data, world, box);
    if (words.some(({ kind }) => kind === 'detail')) expect(placements[0].scaleX * TILE / 0.9).toBeGreaterThanOrEqual(8);
  });

  it('draws an arrow for each example door, with a head at every end that people may walk through', () => {
    const headsOf: Record<string, number[]> = { TUR: [2, 1, 1], NLD: [2, 1], AFG: [1] };
    for (const [reader, heads] of Object.entries(headsOf)) {
      const { over } = arrange(steps.find(({ id }) => id === 'two-doors')!.scene(reader, data), data, world, box);
      expect(over.filter(({ kind }) => kind === 'link').map(({ d }) => d.split('M').length - 2), reader).toEqual(heads);
    }
  });
});

describe.each(boxes)('the words in a picture at $width px', (box) => {
  it('say what the dip over the years is, between the edge and the names', () => {
    const { words, lines } = arrange(scene({ layout: 'by-year', colour: 'plain' }), data, worlds[boxes.indexOf(box)], box);
    const { left, right } = rectOfWords(words.find(({ text }) => /pandemic/i.test(text))!);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(lines!.right + 1);
  });

  it('mark the exceptions among the groups, because the names stand on countries of another colour', () => {
    for (const reader of passports) {
      const { words, placements, over } = arrange(sceneFor(reader, { colour: 'community' }), data, worlds[boxes.indexOf(box)], box);
      const pins = over.filter(({ kind }) => kind === 'pin').map(({ d }) => d);
      for (const { iso3, name } of countries) {
        const place = placements[data.codes.indexOf(iso3)];
        const text = words.find((word) => word.kind === 'name' && word.text === name);
        if (!text || place.asDot) continue;
        const { left, right, top, bottom } = rectOfWords(text);
        const isOnIt = left < place.x && place.x < right && top < place.y && place.y < bottom;
        // A small state that is drawn as a dot in the middle of its neighbour leaves no room for a pin.
        const isTaken = placements.some((other) => other.asDot && Math.hypot(other.x - place.x, other.y - place.y) < 6);
        if (!isOnIt && !isTaken) expect(pins, `${name} for ${reader}`).toContain(pin(place));
      }
    }
  });

  it('name the diagonal of the scatter only where they cover no country', () => {
    const { words, placements } = arrange(scene({ layout: 'by-balance' }), data, worlds[boxes.indexOf(box)], box);
    const name = words.find(({ text }) => text === 'As many in as out');
    if (box.width === 950) expect(name).toBeDefined();
    if (name) expect(data.codes.filter((_, i) => overlap(rectOfWords(name), rectOf(placements[i])))).toEqual([]);
  });

  it('are large enough to read', () => {
    for (const layout of layouts) {
      const { words } = arrange(scene({ layout, colour: 'relation' }), data, worlds[boxes.indexOf(box)], box);
      for (const { kind, text, size } of words) expect(size, `${layout}: ${text}`).toBeGreaterThanOrEqual(kind === 'share' ? 11 : 11.5);
    }
  });
});

describe.each(boxes)('a line that is pointed at, at $width px', (box) => {
  const world = worlds[boxes.indexOf(box)];
  const view = scene({ layout: 'by-year', colour: 'plain' });
  const picture = arrange(view, data, world, box);

  it.each(data.codes)('is drawn over the others and named at its end for %s', (iso3) => {
    const { over, words } = highlightLine(iso3, view, data, picture, box);
    const i = data.codes.indexOf(iso3);
    const kind = iso3 === 'TUR' ? 'active-reader-line' : 'active-line';
    expect(over.filter((stroke) => stroke.kind === kind).map(({ d }) => d)).toEqual([picture.lines!.paths[i]]);

    const series = data.noVisaSeries(iso3);
    const label = words.filter(({ kind: is }) => is === 'active-name').map(({ text }) => text).join(' ');
    expect(label).toBe(`${data.country(iso3).name} ${series.at(-1)!.value}`);
    expect(words.filter(({ kind: is }) => is === 'active-detail').map(({ text }) => text)).toEqual([`${series[0].value} in 2018`]);

    const end = rectOf(picture.placements[i]);
    const lines = words.filter(({ kind: is }) => is === 'active-name').map(rectOfWords);
    expect(Math.abs((lines[0].top + lines.at(-1)!.bottom) / 2 - (end.top + end.bottom) / 2)).toBeLessThan(3 * words[0].size);

    const own = words.filter(({ kind: is }) => is.startsWith('active')).map(rectOfWords).map(inside);
    const others = words.filter(({ kind: is }) => !is.startsWith('active')).map(rectOfWords).map(inside);
    for (const rect of own) {
      expect(rect.left).toBeGreaterThanOrEqual(picture.lines!.right);
      expect(rect.right).toBeLessThanOrEqual(box.width);
      expect(rect.top).toBeGreaterThanOrEqual(0);
      expect(rect.bottom).toBeLessThanOrEqual(box.height);
      expect(others.some((other) => overlap(rect, other))).toBe(false);
    }
  });
});

describe.each([{ width: 244, height: 319 }, { width: 227, height: 319 }, { width: 200, height: 240 }])('a line on a very small screen of $width px', (box) => {
  const world = projectWorld(topology, countries, { width: box.width, height: Math.round(box.width / 2) });
  const view = scene({ layout: 'by-year', colour: 'plain' });
  const picture = arrange(view, data, world, box);

  it('has a name inside the picture for every country', () => {
    for (const iso3 of data.codes) {
      const { words } = highlightLine(iso3, view, data, picture, box);
      const names = words.filter(({ kind }) => kind === 'active-name');
      expect(names.map(({ text }) => text).join(' '), iso3).toContain(data.country(iso3).name);
      for (const rect of names.map(rectOfWords)) {
        expect(rect.left, iso3).toBeGreaterThanOrEqual(-1);
        expect(rect.right, iso3).toBeLessThanOrEqual(box.width + 1);
      }
    }
  });
});

describe.each([...boxes, { width: 354, height: 418 }, { width: 284, height: 304 }])('the lines at half of all in the bars, at $width by $height px', (box) => {
  const world = projectWorld(topology, countries, { width: box.width, height: Math.round(box.width / 2) });
  it.each(['by-doors', 'by-people'] as const)('have words that fit and stay clear of all others in "%s"', (layout) => {
    for (const direction of ['out', 'in'] as const) {
      const { words } = arrange(scene({ layout, direction, colour: 'openness' }), data, world, box);
      const rects = words.map(rectOfWords).map(inside);
      const own = words.flatMap(({ kind }, i) => (kind === 'note' ? [i] : []));
      expect(own.length).toBeGreaterThan(1);
      for (const i of own) {
        expect(rects[i].left, words[i].text).toBeGreaterThanOrEqual(0);
        expect(rects[i].right, words[i].text).toBeLessThanOrEqual(box.width);
        for (const j of words.keys()) expect(i !== j && overlap(rects[i], rects[j]), `${direction}: ${words[i].text} and ${words[j].text}`).toBe(false);
      }
    }
  });
});

describe.each([
  ...boxes, { width: 354, height: 418 }, { width: 284, height: 304 }, { width: 288, height: 281 }, { width: 288, height: 215 },
])('the lines at half of each side, at $width by $height px', (box) => {
  const world = projectWorld(topology, countries, { width: box.width, height: Math.round(box.width / 2) });
  it('are always drawn, and their words stay clear of everything', () => {
    for (const subject of data.codes) {
      const { words, under, placements } = arrange(scene({ layout: 'by-doors', colour: 'admission', subject }), data, world, box);
      const rects = words.map(rectOfWords).map(inside);
      const own = words.flatMap(({ kind }, i) => (kind === 'note' ? [i] : []));
      const lines = under.filter(({ kind }) => kind === 'guide').map(({ d }) => d.match(/-?[\d.]+/g)!.map(Number));
      const sides = new Set(data.codes.filter((iso3) => iso3 !== subject).map((iso3) => data.letsIn('latest', subject, iso3)));
      expect(lines.length, subject).toBe(sides.size);
      // The lowest pictures have room for the words of one line only.
      const isInStory = [SCHENGEN_HOST, FLIPPED_HOST].includes(subject);
      if (isInStory && box.height >= 280) expect(own.length, subject).toBeGreaterThanOrEqual(lines.length * 2);
      const strips = lines.map(([x, bottom, , top]) => ({ left: x - 1, right: x + 1, top, bottom }));
      const drawn = [...placements.map(rectOf), ...strips];
      for (const i of own) {
        expect(rects[i].left, `${subject}: ${words[i].text}`).toBeGreaterThanOrEqual(0);
        expect(rects[i].right, `${subject}: ${words[i].text}`).toBeLessThanOrEqual(box.width);
        expect(drawn.some((mark) => overlap(rects[i], mark)), `${subject}: ${words[i].text} on a bar or a line`).toBe(false);
        for (const j of words.keys()) expect(i !== j && overlap(rects[i], rects[j]), `${subject}: ${words[i].text} and ${words[j].text}`).toBe(false);
      }
    }
  }, 20_000);
});

it('says what a bar is in both directions', () => {
  const captions = (direction: 'out' | 'in') => arrange(scene({ layout: 'by-doors', direction }), data, worlds[0], boxes[0]).words.map(({ text }) => text);
  expect(captions('out')).toContain('Each bar is one passport, fewest doors first');
  expect(captions('in')).toContain('Each bar is one country, fewest passports first');
});

describe('the names at the ends of the lines', () => {
  it('are the ones on screen while a line is pointed at', () => {
    const view = scene({ layout: 'by-year', colour: 'plain' });
    const picture = arrange(view, data, worlds[0], boxes[0]);
    const { names, words } = highlightLine('DEU', view, data, picture, boxes[0]);
    expect(names.map(({ iso3 }) => iso3)).toContain('DEU');
    expect(names).toHaveLength(new Set(names.map(({ iso3 }) => iso3)).size);
    for (const { iso3 } of names) expect(words.map(({ text }) => text).join(' ')).toContain(data.country(iso3).name);
    for (const [i, one] of names.entries()) for (const two of names.slice(i + 1)) expect(overlap(one.rect, two.rect)).toBe(false);
  });

  it('know their country, so that they can be pointed at too', () => {
    const { lines } = arrange(scene({ layout: 'by-year', colour: 'plain' }), data, worlds[0], boxes[0]);
    expect(lines!.names.length).toBeGreaterThan(3);
    for (const { iso3, text } of lines!.names) expect(text).toBe(`${data.country(iso3).name} ${data.noVisaSeries(iso3).at(-1)!.value}`);
  });
});

it.each([{ width: 354, height: 309 }, { width: 324, height: 300 }, { width: 370, height: 290 }])('the map of the groups names countries of every example in the words at $width px', (box) => {
  const world = projectWorld(topology, countries, { width: box.width, height: Math.round(box.width / 2) });
  const { words } = arrange(scene({ colour: 'community', other: null }), data, world, box);
  const names = words.filter(({ kind }) => kind === 'name').map(({ text }) => text);
  expect(names).toEqual(expect.arrayContaining(['Israel', 'Singapore', 'Egypt', 'Japan', 'China', 'Brazil', 'Peru']));
});

describe('blendArrangements', () => {
  const box = boxes[0];
  const [world] = worlds;
  const singapore = data.codes.indexOf('SGP');
  const qatar = data.codes.indexOf('QAT');
  const far = arrange(scene({}), data, world, box);
  const close = arrange(scene({ focus: 'middle-east' }), data, world, box);
  const tiles = arrange(scene({ layout: 'tiles' }), data, world, box);

  it('starts and ends exactly on the two arrangements', () => {
    expect(blendArrangements(far, tiles)(0).placements).toEqual(far.placements);
    expect(blendArrangements(far, tiles)(1).placements).toEqual(tiles.placements);
  });

  it('holds back the words until the countries have arrived', () => {
    expect([0, 0.5, 0.99, 1].map((t) => blendArrangements(far, tiles)(t).settled)).toEqual([false, false, false, true]);
    const recoloured = arrange(scene({ layout: 'tiles', colour: 'relation' }), data, world, box);
    expect(blendArrangements(tiles, recoloured)(0).settled).toBe(true);
  });

  it('shows the real shape while the map moves closer or further away', () => {
    expect(blendArrangements(far, close)(0.5).placements[qatar].asDot).toBe(false);
    expect(blendArrangements(close, far)(0.5).placements[qatar].asDot).toBe(false);
    expect(blendArrangements(far, close)(0.5).placements[singapore].asDot).toBe(true);
  });

  it('turns dots into tiles directly', () => {
    expect(blendArrangements(far, tiles)(0.5).placements[qatar]).toMatchObject({ asDot: true, tileness: 0.5 });
  });
});

describe('factAbout', () => {
  it('says what the colour means for each country', () => {
    expect(factAbout('FRA', scene({}), data)).toBe(`opens ${data.openDoors('latest', 'FRA')} doors`);
    expect(factAbout('FRA', scene({ direction: 'in' }), data)).toBe(`lets in ${data.welcome('latest', 'FRA')} passports`);
    expect(factAbout('DEU', scene({ colour: 'access', subject: 'FRA' }), data)).toBe('Visa-free');
    expect(factAbout('FRA', scene({ colour: 'access', subject: 'FRA' }), data)).toBe('Own country');
    expect(factAbout('FRA', scene({ colour: 'community' }), data)).toBe('Europe group');
    expect(factAbout('IND', scene({ layout: 'by-people' }), data)).toMatch(/^opens \d+ doors, 1\.\d+ billion people$/);
    expect(factAbout('XKX', scene({ layout: 'by-year', colour: 'plain' }), data)).toMatch(/^no visa needed for \d+ places, \d+ in 2018$/);
  });

  it('says how many doors a passport opens and whether the country lets it in', () => {
    const togo = scene({ layout: 'by-doors', colour: 'admission', subject: 'TGO' });
    expect(factAbout('KEN', togo, data)).toBe(`opens ${data.openDoors('latest', 'KEN')} doors, let in by Togo`);
    expect(factAbout('DEU', togo, data)).toBe(`opens ${data.openDoors('latest', 'DEU')} doors, not let in by Togo`);
    expect(factAbout('TGO', togo, data)).toBe(`opens ${data.openDoors('latest', 'TGO')} doors, own country`);
    const schengen = scene({ layout: 'by-doors', colour: 'admission', subject: 'DEU' });
    expect(factAbout('JPN', schengen, data)).toBe(`opens ${data.openDoors('latest', 'JPN')} doors, let in by all 29 Schengen countries`);
    expect(factAbout('IND', { ...schengen, layout: 'tiles' }, data)).toBe('Let in by none of the 29 Schengen countries');
    for (const iso3 of ['DEU', 'FRA']) expect(factAbout(iso3, schengen, data)).toMatch(/, one of the 29 Schengen countries$/);
  });

  it('names the group that a country had in the year on the screen', () => {
    for (const { id: snapshot } of meta.snapshots.filter(({ id }) => data.communities(id))) {
      const view = scene({ layout: 'tiles', colour: 'community', snapshot });
      const { groups } = data.communities(snapshot)!;
      for (const iso3 of data.codes) {
        const own = groups.find(({ members }) => members.includes(iso3));
        expect(factAbout(iso3, view, data), `${iso3} in ${snapshot}`).toBe(own ? groupName(own.id) : 'In no group');
      }
    }
  });

  it('reads the same rule from both sides', () => {
    const out = scene({ colour: 'access', subject: 'DEU' });
    expect(factAbout('TUR', out, data)).toBe('Visa-free');
    expect(factAbout('TUR', { ...out, direction: 'in' }, data)).toBe('Visa required');
    expect(ruleInWords('TUR', 'DEU', 'latest', data)).toBe('With a passport from Türkiye, Germany asks for a visa before travel.');
  });
});

describe('words for a relation', () => {
  it('speaks to the reader about their own passport and names any other', () => {
    expect(factAbout('ZAF', sceneFor('DEU', { colour: 'relation' }), data)).toBe('Open to you only');
    expect(factAbout('ZAF', sceneFor('TUR', { colour: 'relation', subject: 'DEU' }), data)).toBe('Open to Germany, not to them');
    expect(factAbout('DEU', sceneFor('TUR', { colour: 'relation', subject: 'ZAF' }), data)).toBe('Open to them, not to South Africa');
    expect(factAbout('DEU', sceneFor('DEU', { colour: 'relation' }), data)).toBe('Own country');
  });
});

describe('internal group ids', () => {
  it('never reach the words on the page', () => {
    for (const { id: snapshot } of meta.snapshots) {
      const ids = communities.snapshots[snapshot]?.groups.map((group) => group.id) ?? [];
      const view = scene({ layout: 'by-community', colour: 'community', snapshot });
      const words = [sceneTitle(view, data), ...data.codes.map((iso3) => factAbout(iso3, view, data))];
      for (const id of ids) expect(words).not.toContain(id);
      for (const word of words) expect(word).toMatch(/^[A-Z]/);
    }
  });
});

describe('pointing', () => {
  const at = (x: number, y: number) => ({ x, y, scaleX: 1, scaleY: 1, tileness: 1, asDot: true });
  const placements = [at(0, 0), at(30, 0), at(60, 5), at(0, 40)];

  it('finds the nearest country within reach', () => {
    expect(nearest(placements, 27, 4, 14)).toBe(1);
    expect(nearest(placements, 200, 200, 14)).toBe(-1);
  });

  it('moves to the closest country in the direction of an arrow key', () => {
    expect(nextInDirection(placements, 0, 'ArrowRight')).toBe(1);
    expect(nextInDirection(placements, 1, 'ArrowRight')).toBe(2);
    expect(nextInDirection(placements, 0, 'ArrowDown')).toBe(3);
    expect(nextInDirection(placements, 2, 'ArrowLeft')).toBe(1);
  });

  it('stays put at the edge', () => {
    expect(nextInDirection(placements, 0, 'ArrowUp')).toBe(0);
  });

  it('passes over a country that the picture leaves out', () => {
    expect(nextInDirection([at(30, 0), ABSENT], 0, 'ArrowLeft')).toBe(0);
  });

  it('reaches every country by the first letter of its name', () => {
    const names = countries.map(({ name }) => name);
    for (const { name } of countries) {
      const reached = new Set<number>();
      let current = names.indexOf('Türkiye');
      while (!reached.has(current = nextNamed(names, current, name[0].toLowerCase()))) reached.add(current);
      expect(reached, name).toContain(names.indexOf(name));
    }
    expect(nextNamed(names, 7, 'x')).toBe(7);
  });

  it('finds the closest line anywhere along it, not only at its points', () => {
    const lines = [[{ x: 0, y: 0 }, { x: 100, y: 0 }], [{ x: 0, y: 40 }, { x: 100, y: 60 }]];
    expect(nearestLine(lines, 50, 10, 30)).toBe(0);
    expect(nearestLine(lines, 50, 44, 30)).toBe(1);
    expect(nearestLine(lines, 50, 90, 30)).toBe(-1);
    expect(nearestLine(lines, 130, 0, 20)).toBe(-1);
  });

  it('prefers the line that is drawn in front where lines run on top of each other', () => {
    const shared = [{ x: 0, y: 0 }, { x: 100, y: 0 }];
    expect(nearestLine([shared, shared, shared], 50, 10, 30)).toBe(0);
    expect(nearestLine([shared, shared, shared], 50, 10, 30, [2, 1])).toBe(2);
    expect(nearestLine([shared, [{ x: 0, y: 40 }, { x: 100, y: 40 }]], 50, 10, 30, [1])).toBe(0);
  });

  it('finds the reader anywhere along their own line', () => {
    for (const reader of ['NLD', 'TUR', 'DEU']) {
      const { points } = arrange(scene({ layout: 'by-year', colour: 'plain', reader, subject: reader }), data, worlds[0], boxes[0]).lines!;
      const own = data.codes.indexOf(reader);
      points[own].slice(1).forEach((end, i) => {
        const from = points[own][i];
        expect(nearestLine(points, (from.x + end.x) / 2, (from.y + end.y) / 2, 40, [own]), `${reader} ${i}`).toBe(own);
      });
    }
  });

  it('never finds a country that a list leaves out', () => {
    expect(nearest([ABSENT, at(30, 0)], 4, 4, 14)).toBe(-1);
    expect(nearest([ABSENT, at(10, 0)], 2, 2, 14)).toBe(1);
  });

  it('walks along bars from left to right, however thin or tall they are', () => {
    const bars = [at(50, 0), at(10, 90), at(30, 400)];
    expect(nextBar(bars, 1, 'ArrowRight')).toBe(2);
    expect(nextBar(bars, 0, 'ArrowRight')).toBe(0);
    expect(barAt(bars, 33)).toBe(2);
  });
});

describe('inkOn', () => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const fills = [...palette.open, palette.selected, ...Object.values(palette.access), ...Object.values(palette.communities), ...Object.values(palette.relation), palette.unknown];

  it.each([...new Set(fills)])('gives readable letters on %s', (fill) => {
    const [light, dark] = [luminance(fill), luminance(inkOn(fill))].sort((a, b) => b - a);
    expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5);
  });

  it('has bands in rising order', () => {
    expect(doorBands).toEqual([...doorBands].sort((a, b) => a - b));
  });
});
