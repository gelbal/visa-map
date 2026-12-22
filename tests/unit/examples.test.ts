// ABOUTME: Tests the examples that the story picks for each reader: three kinds of door, and a passport to trade with.
// ABOUTME: Runs for every passport, because an example that fits one reader can be false for another.
import { describe, expect, it } from 'vitest';
import { nameInText } from '../../src/data/country-names.ts';
import { Dataset } from '../../src/data/dataset.ts';
import { exampleSentences, tradeWords } from '../../src/data/sentences.ts';
import { doorExamples, keptDoors, tradeFor } from '../../src/scene/examples.ts';
import { LATEST } from '../../src/scene/scene.ts';
import { steps } from '../../src/scene/steps.ts';
import { settle } from '../../src/scene/support.ts';
import { communities, countries, findings, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const everyPassport = data.codes;
const sceneAt = (id: string, reader: string) => steps.find((step) => step.id === id)!.scene(reader, data);
const named = (iso3: string) => nameInText(data.country(iso3));

describe('the example doors', () => {
  it.each(everyPassport)('are real for %s, one for each kind it has', (iso3) => {
    const examples = doorExamples(iso3, data);
    for (const { relation, members } of data.relations(LATEST, iso3)) {
      if (relation === 'neither') continue;
      const example = examples.find((candidate) => candidate.relation === relation);
      expect(example !== undefined, relation).toBe(members.length > 0);
      if (example) expect(members).toContain(example.iso3);
    }
    expect(examples.length).toBeGreaterThan(0);
  });

  it('are about the reader in the picture and in the words', () => {
    for (const iso3 of everyPassport) {
      const scene = sceneAt('two-doors', iso3);
      expect(settle(scene, data)).toEqual(scene);
      expect(scene).toMatchObject({ reader: iso3, subject: iso3 });
      expect(scene.spotlight).toEqual(doorExamples(iso3, data).map((example) => example.iso3));
    }
  });

  it('are countries that many readers know', () => {
    expect(doorExamples('NLD', data)).toEqual([{ relation: 'both', iso3: 'USA' }, { relation: 'out', iso3: 'CHN' }]);
    expect(doorExamples('TUR', data).map(({ relation }) => relation)).toEqual(['both', 'out', 'in']);
  });

  it('do not stand next to the reader when there is a choice, so the arrow can be seen', () => {
    expect(doorExamples('CAN', data).map(({ iso3 }) => iso3)).not.toContain('USA');
    expect(doorExamples('NPL', data).map(({ iso3 }) => iso3)).not.toContain('CHN');
  });

  it('are spread over the picture, so three arrows do not lie on top of each other', () => {
    const places = doorExamples('TUR', data).map(({ iso3 }) => data.country(iso3).region);
    expect(new Set(places).size).toBeGreaterThan(1);
  });

  it.each(everyPassport)('read well for %s', (iso3) => {
    const sentences = exampleSentences(iso3, data);
    for (const sentence of sentences) {
      expect(sentence).toMatch(/^[A-ZÅ].*\.$/);
      expect(sentence).not.toMatch(/undefined|null|NaN|—/);
    }
    for (const example of doorExamples(iso3, data)) expect(sentences.join(' ')).toContain(named(example.iso3).replace(/^the /, ''));
  });

  it('describe a refusal as the rule it is, which can have exceptions', () => {
    const words = data.codes.flatMap((iso3) => exampleSentences(iso3, data)).join(' ');
    expect(words).toContain('are generally refused entry to');
    expect(words).not.toMatch(/not allowed|for good/);
  });

  it('say what the closed side asks for', () => {
    expect(exampleSentences('NLD', data)).toEqual([
      'The Netherlands and the United States let each other’s citizens in. That door opens both ways, so the arrow has two heads.',
      'China lets in citizens of the Netherlands. Citizens of China need a visa before they can enter the Netherlands. That door is one-way.',
    ]);
    expect(exampleSentences('AFG', data)[0]).toBe('Afghanistan lets in nobody without a visa arranged first, so no arrow here has two heads.');
  });
});

describe('trading passports', () => {
  const bottom = findings['bottom-passport'].value as number;

  it('is with Afghanistan for everyone, and with the top passport for Afghans', () => {
    expect(tradeFor('NLD', data)).toEqual({ from: 'NLD', to: 'AFG' });
    expect(tradeFor('AFG', data)).toEqual({ from: 'ARE', to: 'AFG' });
  });

  it.each(everyPassport)('shows %s both passports, on the map and then as tiles', (iso3) => {
    const { from, to } = tradeFor(iso3, data);
    for (const [id, layout] of [['afghanistan-map', 'map'], ['afghanistan-tiles', 'tiles']]) {
      const scene = sceneAt(id, iso3);
      expect(settle(scene, data)).toEqual(scene);
      expect(scene).toMatchObject({ reader: iso3, subject: from, other: to, colour: 'comparison', layout });
      expect([scene.subject, scene.other]).toContain(iso3);
    }
  });

  it.each(everyPassport)('counts the doors that %s keeps, loses and gains', (iso3) => {
    const { from, to } = tradeFor(iso3, data);
    const [before, after] = [from, to].map((passport) => data.openDoorsOf(LATEST, passport));
    const kept = keptDoors(iso3, data);
    expect(kept.toSorted()).toEqual(before.filter((place) => after.includes(place)).toSorted());
    expect(after).toHaveLength(bottom);
    // The story names the three smallest of them, so there have to be three.
    expect(kept.filter((place) => data.country(place).population < 1_500_000).length).toBeGreaterThanOrEqual(3);

    const { headline, colours, places } = tradeWords(iso3, data);
    expect(headline.match(/\d+/g)!.map(Number)).toEqual([kept.length, before.length]);
    const gained = after.filter((place) => !before.includes(place) && place !== from);
    for (const place of gained) expect(places).toContain(named(place));
    // Every door of the Afghan passport is accounted for, also the one to the reader's own country.
    const isOneOfThem = after.includes(from);
    expect(kept.length + gained.length + Number(isOneOfThem)).toBe(after.length);
    expect(colours.includes(`One of them leads to ${named(from)} itself.`)).toBe(isOneOfThem && from === iso3);
    for (const sentence of [headline, places]) expect(sentence).not.toMatch(/undefined|null|NaN|—|\b0 /);
  });

  it('says it in one line', () => {
    const { length } = keptDoors('NLD', data);
    expect(tradeWords('NLD', data).headline).toBe(
      `Trade your passport for an Afghan one, and ${length} of your ${data.openDoors(LATEST, 'NLD')} doors stay open`,
    );
    expect(tradeWords('AFG', data).headline).toMatch(/^An Afghan passport opens \d+ of the \d+ doors that one from the United Arab Emirates opens$/);
  });
});
