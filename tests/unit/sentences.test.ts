// ABOUTME: Tests the sentences about the reader's own passport, above all when a count is zero.
// ABOUTME: Every sentence must read well for every passport in the data, not only for the default one.
import { describe, expect, it } from 'vitest';
import { nameInText } from '../../src/data/country-names.ts';
import { Dataset } from '../../src/data/dataset.ts';
import { comparisonLabel, relationLabel, relationSummary, ruleInWords, sceneTitle } from '../../src/data/facts.ts';
import {
  changeSentence, closedDoors, comparisonSentence, dateNote, doorsBetweenGroups, groupSentence, inWords, neighbourSentence,
  rankSentence, refusal, relationSentences, welcomeSentence,
} from '../../src/data/sentences.ts';
import { inFull, StoryFacts } from '../../src/data/story-facts.ts';
import { sceneFor } from '../../src/scene/scene.ts';
import { communities, corrections, countries, findings, matrices, meta, passports } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const facts = new StoryFacts({ findings, passports, corrections });
const about = (iso3: string) => ({ name: nameInText(data.country(iso3)), counts: passports.passports[iso3] });
const relations = (iso3: string) => relationSentences(about(iso3).name, about(iso3).counts).join(' ');

describe('relationSentences', () => {
  it('counts all four kinds when there are four', () => {
    const { both, onlyOut, onlyIn, neither } = about('TUR').counts;
    expect(relations('TUR')).toBe(
      `With a passport from Türkiye, ${both} doors open both ways. ${onlyOut} open to you and not to them. ` +
        `${onlyIn} open to them and not to you. ${neither} are closed on both sides.`,
    );
  });

  it('says what a zero means', () => {
    expect(relations('AFG')).toContain('no door opens both ways, because Afghanistan lets in nobody without a visa');
    expect(relations('DEU')).toContain('No door opens to them only');
    expect(relations('KEN')).toContain('No door opens to you only');
    expect(relations('KEN')).toContain('None is closed on both sides.');
  });
});

const everyPassport = countries.map(({ iso3 }) => iso3);

describe('inWords', () => {
  it('spells the numbers up to nine, and leaves the others as digits', () => {
    expect([1, 2, 9, 10, 25].map(inWords)).toEqual(['one', 'two', 'nine', '10', '25']);
  });
});

describe('every sentence about the reader', () => {
  it.each(everyPassport)('reads well for %s', (iso3) => {
    const { name, counts } = about(iso3);
    const text = [
      closedDoors(iso3, data),
      rankSentence(name, iso3, passports),
      ...relationSentences(name, counts),
      welcomeSentence(name, counts),
      changeSentence(name, counts.noVisa),
      groupSentence(name, iso3, data),
      neighbourSentence(name, iso3, data),
      ...doorsBetweenGroups(name, iso3, data),
    ];
    for (const sentence of text) {
      expect(sentence).toMatch(/^[A-Z0-9].*[.a-z)]$/);
      expect(sentence).not.toMatch(/undefined|null|NaN|\b0 |\b1 (doors|passports|places|open|are|two-way doors)\b|—/);
    }
    for (const sentence of doorsBetweenGroups(name, iso3, data)) expect(sentence).not.toMatch(/\b[1-9]\b/);
  });
});

describe('the rank of a passport', () => {
  it.each(everyPassport)('is joint for %s exactly when another passport opens as many doors', (iso3) => {
    const { name, counts } = about(iso3);
    const shares = everyPassport.filter((other) => passports.passports[other].out === counts.out).length > 1;
    const number = `${shares ? 'joint number' : 'number'} ${counts.rank} of ${everyPassport.length}, with ${counts.out}.`;
    expect(rankSentence(name, iso3, passports)).toMatch(new RegExp(` is ${number.replaceAll('.', '\\.')}$`));
  });
});

describe('the doors that are closed', () => {
  it.each(everyPassport)('are said to refuse %s only where a place does', (iso3) => {
    const refusing = everyPassport.filter((place) => data.access('latest', iso3, place) === 'N').length;
    const words = refusing === 0 ? '' : `, and ${inWords(refusing)} ${refusing === 1 ? 'refuses' : 'refuse'} entry`;
    expect(closedDoors(iso3, data).split('until the paperwork is done')[1]).toBe(words);
    expect(refusal(iso3, data)).toBe({ 0: '', 1: 'The black one refuses this passport.' }[refusing] ?? 'The black ones refuse this passport.');
  });
});

describe('the groups of the reader', () => {
  const linked = (iso3: string, other: string) => {
    const isFree = (from: string, to: string) => ['F', 'T'].includes(data.access('latest', from, to));
    return other !== iso3 && isFree(iso3, other) && isFree(other, iso3);
  };

  it.each(everyPassport)('are described as they are for %s', (iso3) => {
    const { name } = about(iso3);
    const { groups } = data.communities('latest')!;
    const own = data.groupOf('latest', iso3);
    const twoWay = everyPassport.filter((other) => data.relation('latest', iso3, other) === 'both');
    const counts = groups.map(({ label, members }) => ({ label, count: members.filter((member) => twoWay.includes(member)).length }));
    const some = counts.filter(({ count }) => count > 0);
    const [headline, text] = doorsBetweenGroups(name, iso3, data);

    const spread = headline.match(/ are spread over (\w+) groups$/);
    if (spread) expect(spread[1]).toBe(inWords(some.length));
    if (spread) expect(some.length).toBeGreaterThan(1);
    if (headline.startsWith('Only one group ')) expect(some.map(({ label }) => label)).toEqual([headline.split(': ')[1]]);
    if (headline.startsWith('No group ')) expect(some).toEqual([]);
    const most = headline.match(/^(Most|Both|All \w+) two-way doors with .* lead to one group: (.*)$/);
    if (most) {
      const { count } = counts.find(({ label }) => label === most[2])!;
      expect(count).toBeGreaterThan(twoWay.length / 2);
      expect(most[1] === 'Most').toBe(count < twoWay.length);
      expect(text.includes('groups follow the whole pattern of links')).toBe(own !== undefined && own.label !== most[2]);
    }
    expect([spread, most, headline.match(/^(Only one|No) group has a two-way door with /)].filter(Boolean)).toHaveLength(1);

    if (own) expect(groupSentence(name, iso3, data)).toContain(own.label);
    else {
      expect(everyPassport.filter((other) => linked(iso3, other))).toEqual([]);
      expect(groupSentence(name, iso3, data)).toMatch(/ has no two-way door without a visa, so it is in no group\.$/);
    }
    expect(groupSentence(name, iso3, data).includes('three of ten runs')).toBe(own !== undefined && own.confidence[iso3] < 0.7);
  });
});

describe('the neighbours of the reader', () => {
  it.each(everyPassport)('are counted for %s', (iso3) => {
    const { name } = about(iso3);
    const { subregion } = data.country(iso3);
    const others = everyPassport.filter((other) => other !== iso3 && data.country(other).subregion === subregion);
    const own = data.groupOf('latest', iso3);
    const alike = others.filter((other) => (own ? own.members.includes(other) : data.groupOf('latest', other)));
    const sentence = neighbourSentence(name, iso3, data);
    expect(sentence).toContain(own ? 'the same group' : 'is in no group');
    const total = others.length;
    const count = alike.length;
    const groupless = others.filter((other) => !data.groupOf('latest', other)).length;
    expect(/ and (one is|\w+ are) in none\.$/.test(sentence), sentence).toBe(own !== undefined && total > 1 && groupless > 0);
    if (total === 1) expect(sentence).toMatch(count === 1 ? / is in / : / is not in /);
    else if (count === 0) expect(sentence).toContain(`None of the ${inWords(total)} other countries in`);
    else if (count === total) expect(sentence).toMatch(new RegExp(`all ${inWords(total)} other countries in`, 'i'));
    else expect(sentence).toMatch(new RegExp(`of the ${inWords(total)} other countries in .*${inWords(count)}|${inWords(count)} of the ${inWords(total)} other countries in`, 'i'));
    expect(sentence).toMatch(/^[A-Z].*\.$/);
  });

  it('are described in plain words', () => {
    expect(neighbourSentence('Türkiye', 'TUR', data)).toMatch(/^Of the \d+ other countries in Western Asia, \d+ are in the same group as Türkiye,? and .* in none\.$/);
    expect(neighbourSentence('Afghanistan', 'AFG', data)).toMatch(/^Afghanistan is in no group, although .* other countries in Southern Asia are\.$/);
    expect(neighbourSentence('Canada', 'CAN', data)).toBe('The only other country in Northern America is in the same group as Canada.');
  });
});

describe('names that need an article', () => {
  const withArticle = countries.filter((country) => nameInText(country) !== country.name);

  it('are the plural names, the unions and the republics', () => {
    expect(withArticle.map(({ name }) => name)).toEqual(expect.arrayContaining(['Philippines', 'United States', 'Dominican Republic', 'Gambia']));
    const looksPlural = countries.filter(({ name }) => /^United |Islands$|Republic$|^DR /.test(name));
    expect(withArticle).toEqual(expect.arrayContaining(looksPlural));
  });

  it.each(everyPassport)('have it in every sentence about %s', (iso3) => {
    const { name, counts } = about(iso3);
    const other = iso3 === 'USA' ? 'PHL' : 'USA';
    const comparing = sceneFor('TUR', { subject: iso3, other, colour: 'comparison' });
    const sentences = [
      ...relationSentences(name, counts), welcomeSentence(name, counts), changeSentence(name, counts.noVisa), rankSentence(name, iso3, passports),
      groupSentence(name, iso3, data), ...doorsBetweenGroups(name, iso3, data), comparisonSentence(iso3, other, 'latest', data),
      ruleInWords(iso3, other, 'latest', data), ruleInWords(other, iso3, 'latest', data), ruleInWords(iso3, iso3, 'latest', data),
      ruleInWords(iso3, other, '2018', data), ruleInWords(other, iso3, '2019', data),
      ...(['both', 'out', 'in', 'neither'] as const).flatMap((relation) => (
        [relationLabel(relation, sceneFor('TUR', { subject: iso3 }), data), comparisonLabel(relation, comparing, data)]
      )),
      relationSummary(everyPassport, sceneFor('TUR', { subject: iso3 }), data),
      ...(['access', 'relation', 'comparison'] as const).map((colour) => sceneTitle({ ...comparing, colour }, data)),
    ];
    for (const sentence of sentences) {
      for (const { name: plain } of withArticle) {
        const places = [...sentence.matchAll(new RegExp(`(\\S+ )?${plain}`, 'g'))].map(([, before]) => before);
        expect(places.every((before) => /^the $/i.test(before ?? '')), `${plain} in "${sentence}"`).toBe(true);
      }
    }
  });
});

describe('comparisonSentence', () => {
  it('counts what opens to each of two passports, and says none for zero', () => {
    const sentence = comparisonSentence('TUR', 'DEU', 'latest', data);
    expect(sentence).toMatch(/^Of the \d+ other places, \d+ open to both, \d+ to Türkiye only, \d+ to Germany only and \d+ to neither\.$/);
    const counts = sentence.match(/\d+/g)!.map(Number);
    expect(counts[0]).toBe(countries.length - 2);
    expect(counts.slice(1).reduce((sum, count) => sum + count)).toBe(counts[0]);
    expect(comparisonSentence('AFG', 'SGP', 'latest', data)).toMatch(/, (none|\d+) to Afghanistan only,/);
  });

  it('counts the passports that two destinations let in, like the picture beside it', () => {
    const sentence = comparisonSentence('KEN', 'NLD', 'latest', data, 'in');
    expect(sentence).toMatch(/^Of the \d+ other passports, \d+ are let in by both, \d+ by Kenya only, (none|\d+) by the Netherlands only and (none|\d+) by neither\.$/);
    const { out, both } = Object.fromEntries(data.comparison('latest', 'KEN', 'NLD', 'in').map(({ relation, members }) => [relation, members.length]));
    expect(sentence).toContain(`${both} are let in by both, ${out} by Kenya only`);
    const scene = sceneFor('KEN', { colour: 'comparison', other: 'NLD', direction: 'in' });
    expect(sceneTitle(scene, data)).toContain('which passports Kenya and the Netherlands let in');
  });
});

describe('dateNote', () => {
  it('says how the newest rules were collected and corrected', () => {
    const collected = meta.snapshots.findLast((snapshot) => !snapshot.correctedCorridors)!;
    const corrected = corrections.reduce((sum, { passports }) => sum + passports.length, 0);
    const inForce = corrections.filter(({ effective }) => effective <= collected.date).reduce((sum, { passports }) => sum + passports.length, 0);
    expect(dateNote('latest', data, facts)).toBe(
      `The rules were collected on ${inFull(collected.date)}. We then corrected ${corrected} of them from dated sources. ` +
        `${inForce} of those changes were already in force that day. We checked until ${inFull(data.snapshot('latest').date)}.`,
    );
  });

  it.each(meta.snapshots.map(({ id }) => id))('uses no insider words for %s', (id) => {
    expect(dateNote(id, data, facts)).toMatch(/^[A-Z].*\.$/);
    expect(dateNote(id, data, facts)).not.toMatch(/corridor|snapshot|json|undefined/);
  });
});

describe('nameInText', () => {
  it('adds the article that a name needs inside a sentence', () => {
    expect(nameInText(data.country('USA'))).toBe('the United States');
    expect(nameInText(data.country('TUR'))).toBe('Türkiye');
  });
});
