// ABOUTME: Tests what colour a country gets in each scene, and that colours stay apart for everyone.
// ABOUTME: Simulates the three kinds of colour blindness and measures distance in the OKLab colour space.
import { describe, expect, it } from 'vitest';
import { doorBands, palette } from '../../src/colour/palette.ts';
import { legendFor } from '../../src/colour/legend.ts';
import { paintCountries } from '../../src/colour/paint.ts';
import { Dataset } from '../../src/data/dataset.ts';
import { groupName } from '../../src/data/facts.ts';
import { colours, sceneFor, type Scene } from '../../src/scene/scene.ts';
import { communities, countries, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const colourOf = (iso3: string, change: Partial<Scene>, reader = 'TUR') =>
  paintCountries(sceneFor(reader, change), data)[data.codes.indexOf(iso3)];

describe('paintCountries', () => {
  it('uses darker greens for passports that open more doors', () => {
    expect(colourOf('AFG', {}).fill).toBe(palette.open[0]);
    expect(colourOf('SGP', {}).fill).toBe(palette.open.at(-1));
  });

  it('keeps orange for the reader, whichever country the scene is about', () => {
    for (const colour of colours) {
      for (const subject of ['TUR', 'AFG']) {
        const paints = paintCountries(sceneFor('TUR', { subject, colour, other: 'KEN' }), data);
        const orange = data.codes.filter((_, i) => paints[i].fill === palette.selected);
        expect(orange, `${colour} ${subject}`).toEqual(['TUR']);
      }
    }
  });

  it('rings the country a scene is about, unless that is the reader', () => {
    const ringed = (subject: string) => {
      const paints = paintCountries(sceneFor('TUR', { subject, colour: 'access' }), data);
      return data.codes.filter((_, i) => paints[i].ringed);
    };
    expect(ringed('AFG')).toEqual(['AFG']);
    expect(ringed('TUR')).toEqual([]);
    expect(colourOf('AFG', { subject: 'AFG', colour: 'access' }).outlined).toBe(false);
  });

  it('gives the passport the reader compares with a colour of its own in that comparison', () => {
    const compared = { colour: 'comparison', other: 'AFG' } as const;
    expect(colourOf('AFG', compared)).toMatchObject({ fill: palette.compared, ringed: true });
    expect(colourOf('TUR', compared)).toMatchObject({ fill: palette.selected, ringed: false });
    expect(colourOf('AFG', { ...compared, colour: 'relation' }).fill).not.toBe(palette.compared);
  });

  it('uses green for doors open to the passport and grey for the rest, darker when the other side is let in', () => {
    for (const { relation, members } of data.relations('latest', 'TUR')) {
      expect(members.length, relation).toBeGreaterThan(0);
      for (const other of members) expect(colourOf(other, { colour: 'relation' }).fill).toBe(palette.relation[relation]);
    }
  });

  it('paints a passport green if the country lets it in, and grey if not', () => {
    for (const iso3 of data.codes.filter((code) => !['TUR', 'TGO'].includes(code))) {
      const isLetIn = data.opensDoor(data.access('latest', iso3, 'TGO'));
      expect(colourOf(iso3, { layout: 'by-doors', colour: 'admission', subject: 'TGO' }).fill, iso3).toBe(isLetIn ? palette.access.F : palette.access.R);
    }
    // Citizens are not kept out of their own country.
    expect(colourOf('TGO', { colour: 'admission', subject: 'TGO' })).toMatchObject({ fill: palette.access.F, outlined: false, ringed: true });
  });

  it('marks no single country where one member speaks for all of Schengen', () => {
    const schengen = { layout: 'by-doors', colour: 'admission', subject: 'DEU' } as const;
    expect(colourOf('DEU', schengen).ringed).toBe(false);
    expect(colourOf('DEU', { ...schengen, snapshot: '2024' }).ringed).toBe(true);
    expect(colourOf('DEU', { ...schengen, colour: 'access' }).ringed).toBe(true);
  });

  it('gives an e-visa a hatch, so it reads as neither open nor closed', () => {
    const paints = paintCountries(sceneFor('IND', { colour: 'access' }), data);
    data.codes.forEach((iso3, i) => {
      if (iso3 !== 'IND') expect(paints[i].hatched).toBe(data.access('latest', 'IND', iso3) === 'E');
    });
  });

  it('tells an e-visa from a rule that may have been a visa on arrival', () => {
    const looks = (['E', 'V'] as const).map((code) => {
      const iso3 = data.codes.find((other) => data.access('2019', 'TUR', other) === code)!;
      return colourOf(iso3, { colour: 'access', snapshot: '2019' });
    });
    expect(looks.map(({ hatched }) => hatched)).toEqual([true, true]);
    expect(looks[0].fill).not.toBe(looks[1].fill);
  });

  it('never paints a rule that the source cannot tell as closed', () => {
    const [unclear] = data.relations('2018', 'TUR').find(({ relation }) => relation === 'unknown')!.members;
    const paint = colourOf(unclear, { subject: 'TUR', colour: 'relation', snapshot: '2018' });
    expect(paint).toMatchObject({ fill: palette.unknown, outlined: true });
  });

  it('does not mistake a country without mutual ties for missing data', () => {
    const [alone] = data.communities('latest')!.ungrouped;
    expect(colourOf(alone, { colour: 'community' })).toMatchObject({ fill: palette.ungrouped, outlined: false });
    expect(colourOf(alone, { colour: 'community', snapshot: '2021' }).outlined).toBe(true);
  });

  it('fades everyone outside the spotlight except the reader and the subject', () => {
    const scene = { spotlight: ['FRA'], subject: 'AFG' };
    expect(colourOf('FRA', scene).faded).toBe(false);
    expect(colourOf('TUR', scene).faded).toBe(false);
    expect(colourOf('AFG', scene).faded).toBe(false);
    expect(colourOf('BRA', scene).faded).toBe(true);
  });
});

describe('legendFor', () => {
  const texts = (change: Partial<Scene>, reader: string) => legendFor(sceneFor(reader, change), data).entries.map(({ text }) => text);

  it('explains only colours that are in the picture', () => {
    expect(texts({ layout: 'tiles', colour: 'relation' }, 'DEU')).toEqual(['Open both ways', 'Open to you only', 'Closed both ways']);
    expect(texts({ layout: 'tiles', colour: 'relation' }, 'TUR')).toHaveLength(4);
    expect(texts({ layout: 'map', colour: 'comparison', other: 'AFG' }, 'NLD')).toEqual(
      ['Open to both', 'Open to the Netherlands only', 'Open to neither'],
    );
    expect(texts({ layout: 'matrix', colour: 'community' }, 'TUR')).toHaveLength(4);
  });

  it('says who lets the green passports in, and speaks for all of Schengen where its members agree', () => {
    expect(texts({ layout: 'by-doors', colour: 'admission', subject: 'TGO' }, 'TUR')).toEqual(['Let in by Togo', 'Not let in']);
    expect(texts({ layout: 'by-doors', colour: 'admission', subject: 'DEU' }, 'TUR')).toEqual(['Let in by Schengen', 'Not let in']);
    expect(texts({ layout: 'by-doors', colour: 'admission', subject: 'DEU', snapshot: '2024' }, 'TUR')).toEqual(['Let in by Germany', 'Not let in']);
    expect(texts({ layout: 'map', colour: 'admission', subject: 'KEN' }, 'TUR')).toEqual(['Let in by Kenya']);
    expect(texts({ layout: 'map', colour: 'admission', subject: 'AFG' }, 'TUR')).toEqual(['Not let in by Afghanistan']);
  });

  it('calls each group by its name', () => {
    expect(texts({ layout: 'map', colour: 'community' }, 'TUR')).toEqual(
      ['Europe group', 'Africa and Caribbean group', 'Asia group', 'West Africa group', 'In no group', 'Dashed: between groups'],
    );
  });
});

type Rgb = [number, number, number];

// Machado, Oliveira and Fernandes (2009), full severity, applied to linear RGB.
const vision: Record<string, number[][]> = {
  typical: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const apply = (matrix: number[][], colour: Rgb) => matrix.map((row) => row.reduce((sum, m, i) => sum + m * colour[i], 0)) as Rgb;

function linearRgb(hex: string): Rgb {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  return channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as Rgb;
}

function oklab(colour: Rgb): Rgb {
  const cones = apply([[0.4122, 0.5363, 0.0515], [0.2119, 0.6807, 0.1074], [0.0883, 0.2817, 0.6299]], colour);
  return apply([[0.2105, 0.7936, -0.0041], [1.978, -2.4286, 0.4506], [0.026, 0.7828, -0.8087]], cones.map((c) => Math.cbrt(Math.max(0, c))) as Rgb);
}

function distance(a: string, b: string, matrix: number[][]): number {
  const [first, second] = [a, b].map((hex) => oklab(apply(matrix, linearRgb(hex))));
  return Math.hypot(...first.map((value, i) => value - second[i]));
}

describe.each(Object.entries(vision))('with %s', (_, matrix) => {
  const expectApart = (a: string, b: string, least: number) =>
    expect(distance(a, b, matrix), `${a} and ${b}`).toBeGreaterThan(least);

  it('keeps neighbouring steps of the door scale apart', () => {
    palette.open.slice(1).forEach((colour, i) => expectApart(palette.open[i], colour, 0.06));
  });

  it('keeps open, online, closed and refused apart', () => {
    const answers = [palette.access.F, palette.access.E, palette.access.V, palette.access.R, palette.access.C, palette.access.N];
    answers.forEach((a, i) => answers.slice(i + 1).forEach((b) => expectApart(a, b, 0.08)));
  });

  it('keeps a border closed by the pandemic apart from every kind of open door', () => {
    for (const open of [palette.access.A, palette.access.T]) expectApart(palette.access.C, open, 0.08);
  });

  it('keeps the four relations apart', () => {
    const relations = Object.values(palette.relation);
    relations.forEach((a, i) => relations.slice(i + 1).forEach((b) => expectApart(a, b, 0.08)));
  });

  it('keeps the chosen passport apart from everything around it', () => {
    const others = [...palette.open, ...Object.values(palette.access), ...Object.values(palette.communities), ...Object.values(palette.relation), palette.ungrouped, palette.land];
    others.forEach((colour) => expectApart(palette.selected, colour, 0.08));
  });

  it('keeps the compared passport apart from the answers around it', () => {
    for (const colour of [palette.selected, ...Object.values(palette.relation)]) expectApart(palette.compared, colour, 0.06);
  });

  it('keeps communities apart', () => {
    const colours = [...Object.values(palette.communities), palette.ungrouped];
    colours.forEach((a, i) => colours.slice(i + 1).forEach((b) => expectApart(a, b, 0.06)));
  });
});

describe('the colours of the groups', () => {
  it('each have a name to go with them', () => {
    for (const id of Object.keys(palette.communities)) expect(groupName(id), id).toMatch(/^[A-Z][\w, ]+ group$/);
  });
});

describe('door bands', () => {
  it('uses one colour more than it has thresholds', () => {
    expect(palette.open).toHaveLength(doorBands.length + 1);
  });
});
