// ABOUTME: Tests the examples that the story picks for each reader: three kinds of door, and a passport to trade with.
// ABOUTME: Runs for every passport, because an example that fits one reader can be false for another.
import { describe, expect, it } from 'vitest';
import { nameInText } from '../../src/data/country-names.ts';
import { Dataset } from '../../src/data/dataset.ts';
import { exampleSentences, inWords, tradeWords } from '../../src/data/sentences.ts';
import { defaultOther, doorExamples } from '../../src/scene/examples.ts';
import { MOST_LISTED, SMALL_PLACE } from '../../src/scene/names.ts';
import { LATEST } from '../../src/scene/scene.ts';
import { steps } from '../../src/scene/steps.ts';
import { settle } from '../../src/scene/support.ts';
import { communities, countries, findings, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const everyPassport = data.codes;
const sceneAt = (id: string, reader: string) => steps.find((step) => step.id === id)!.scene(reader, data);
const named = (iso3: string) => nameInText(data.country(iso3));
const keptDoors = (from: string, to: string) => data.comparison(LATEST, from, to, 'out').find(({ relation }) => relation === 'both')!.members;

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
  const places = (iso3: string) => data.openDoorsOf(LATEST, iso3);

  it('starts with the passport that opens the fewest doors, and for its holders with the one that opens the most', () => {
    expect(defaultOther('NLD', data)).toBe('AFG');
    expect(data.openDoors(LATEST, 'AFG')).toBe(findings['bottom-passport'].value);
    expect(defaultOther('AFG', data)).toBe('ARE');
    expect(data.openDoors(LATEST, 'ARE')).toBe(findings['top-passport'].value);
  });

  it.each(everyPassport)('shows %s their own passport beside the other one', (iso3) => {
    const { scene: sceneOf } = steps.find(({ id }) => id === 'two-passports')!;
    const kenyaOrPeru = iso3 === 'KEN' ? 'PER' : 'KEN';
    for (const [scene, other] of [[sceneOf(iso3, data), defaultOther(iso3, data)], [sceneOf(iso3, data, kenyaOrPeru), kenyaOrPeru]] as const) {
      expect(settle(scene, data)).toEqual(scene);
      expect(scene).toMatchObject({ reader: iso3, subject: iso3, other, colour: 'comparison', layout: 'map' });
    }
  });

  it.each(everyPassport)('counts the doors that stay open, close and open when %s trades for any other', (reader) => {
    const digits = (text: string) => text.toLowerCase().replace(/\b(no|none|one|two|three|four|five|six|seven|eight|nine)\b/g, (word) => (
      String(word === 'none' ? 0 : Array.from({ length: 10 }, (_, i) => inWords(i)).indexOf(word))
    ));
    const count = (text: string, words: RegExp) => Number(digits(text).match(words)?.[1] ?? 0);
    for (const other of everyPassport.filter((iso3) => iso3 !== reader)) {
      const pair = `${reader} for ${other}`;
      const [before, after] = [places(reader), places(other)].map((codes) => codes.filter((iso3) => iso3 !== reader && iso3 !== other));
      const kept = before.filter((iso3) => after.includes(iso3)).length;
      const [closed, opened] = [before.length - kept, after.length - kept];
      const changed = [before.filter((iso3) => !after.includes(iso3)), after.filter((iso3) => !before.includes(iso3))];
      const { headline, text } = tradeWords(reader, other, data);
      const said = [headline.split(' from ')[1], ...text].join(' ').replaceAll(named(other), '').replace('another opens', 'one opens');
      expect(count(said, /(\d+) (?:of your )?doors? stays? open/), pair).toBe(kept);
      expect(count(said, /(\d+) (?:doors? |others? |of yours )?closes?/), pair).toBe(closed);
      expect(count(said, /(\d+) (?:new |others? )?(?:doors? |ones )?opens?/), pair).toBe(opened);
      for (const sentence of [headline, ...text]) expect(sentence, pair).not.toMatch(/undefined|null|NaN|—|\b0 |\b1 |  /);
      if (closed > opened) expect(headline, pair).not.toContain('open');
      if (closed < opened) expect(headline, pair).not.toContain('close');
      if (closed === opened && closed > 0) expect(headline, pair).toMatch(/ closes? while .* opens?$/);
      for (const places of changed) if (places.length <= MOST_LISTED) for (const iso3 of places) expect(text.join(' '), pair).toContain(named(iso3));
      // Nobody should look for the missing door when the two countries are open to each other.
      const isOpenBetween = places(reader).includes(other) || places(other).includes(reader);
      expect(said.includes('The two countries themselves are not counted.'), pair).toBe(isOpenBetween);
    }
  });

  it('points at the small places when few doors stay open, as the map names them', () => {
    const { text } = tradeWords('NLD', 'AFG', data);
    const small = keptDoors('NLD', 'AFG').filter((iso3) => data.country(iso3).population < SMALL_PLACE);
    expect(text.at(-1)).toContain(`${inWords(small.length)} lead to places with fewer than 1.5 million people`);
    expect(tradeWords('NLD', 'JPN', data).text.join(' ')).not.toContain('fewer than');
  });

  it('names the doors that change when they are few', () => {
    expect(tradeWords('BEL', 'ESP', data)).toMatchObject({
      headline: 'Trade your passport for one from Spain, and one door opens',
      text: [expect.stringContaining('The new door is Nauru.')],
    });
    expect(tradeWords('ALB', 'NIC', data).headline).toMatch(/, and (\d+) doors close while \1 others open$/);
  });

  it('says it in one line', () => {
    const closed = data.openDoors(LATEST, 'NLD') - keptDoors('NLD', 'AFG').length;
    expect(tradeWords('NLD', 'AFG', data).headline).toBe(`Trade your passport for one from Afghanistan, and ${closed} doors close`);
    expect(tradeWords('AFG', 'ARE', data).headline).toMatch(/^Trade your passport for one from the United Arab Emirates, and \d+ doors open$/);
    expect(tradeWords('BEL', 'DEU', data).headline).toBe('Trade your passport for one from Germany, and no door opens or closes');
    expect(tradeWords('NLD', 'AFG', data).text[0]).toContain('A passport from Afghanistan opens fewer doors than any other.');
    expect(tradeWords('NLD', 'ARE', data).text[0]).toContain('A passport from the United Arab Emirates opens more doors than any other.');
  });
});
