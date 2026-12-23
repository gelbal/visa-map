// ABOUTME: Tests the sentences about the reader's own passport, above all when a count is zero.
// ABOUTME: Every sentence must read well for every passport in the data, not only for the default one.
import { describe, expect, it } from 'vitest';
import { nameInText } from '../../src/data/country-names.ts';
import { Dataset } from '../../src/data/dataset.ts';
import { comparisonLabel, groupName, relationLabel, relationSummary, ruleInWords, sceneTitle } from '../../src/data/facts.ts';
import {
  closedDoors, comparisonSentence, dateNote, doorsBetweenGroups, flippedSentence, groupSentence, inWords, neighbourSentence, spreadOf,
  rankSentence, refusal, relationSentences, schengenSentence, welcomeSentence, yearsSentences,
} from '../../src/data/sentences.ts';
import { sceneFor } from '../../src/scene/scene.ts';
import { asRead, communities, countries, findings, matrices, meta, passports } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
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
      ...yearsSentences(iso3, data).map((sentence) => asRead(sentence, iso3)),
      groupSentence(name, iso3, data),
      neighbourSentence(name, iso3, data),
      ...doorsBetweenGroups(name, iso3, data),
    ];
    for (const sentence of text) {
      expect(sentence).toMatch(/^[A-Z0-9].*[.a-z)]$/);
      expect(sentence).not.toMatch(/undefined|null|NaN|\b0 |[{}]|\d\. \d|\b(we|our|us)\b|\b1 (doors|passports|places|open|are|two-way doors)\b|—/);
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
    const [doors, refused] = closedDoors(iso3, data).split(' closed until the paperwork is done');
    expect(refused).toBe(words);
    // A place that refuses entry has no paperwork to offer, so it is counted once.
    const waiting = everyPassport.length - 1 - data.openDoors('latest', iso3) - refusing;
    expect(doors).toBe(`${refusing === 0 ? 'The other' : 'Another'} ${waiting} ${waiting === 1 ? 'door stays' : 'doors stay'}`);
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
    const counts = groups.map(({ id, members }) => ({ group: groupName(id), count: members.filter((member) => twoWay.includes(member)).length }));
    const some = counts.filter(({ count }) => count > 0);
    const [headline, text] = doorsBetweenGroups(name, iso3, data);

    const spread = headline.match(/ are spread over (\w+) groups$/);
    if (spread) expect(spread[1]).toBe(inWords(some.length));
    if (spread) expect(some.length).toBeGreaterThan(1);
    const only = headline.match(/^Only the ([\w ]+ group) shares a two-way door with you$/);
    if (only) expect(some.map(({ group }) => group)).toEqual([only[1]]);
    const none = headline === 'No group shares a two-way door with you';
    if (none) expect(some).toEqual([]);
    const most = headline.match(/^(Most|Both|All \w+) of your two-way doors lead to the ([\w ]+ group)$/);
    if (most) {
      const { count } = counts.find(({ group }) => group === most[2])!;
      expect(count).toBeGreaterThan(twoWay.length / 2);
      expect(most[1] === 'Most').toBe(count < twoWay.length);
      const group = groups.find(({ id }) => groupName(id) === most[2])!;
      expect(text).toContain(`The ${most[2]} has ${group.members.length} countries, ${spreadOf(group, data)}.`);
      expect(text.includes('groups follow the whole pattern of links')).toBe(own !== undefined && groupName(own.id) !== most[2]);
    }
    expect([spread, most, only, none].filter(Boolean), headline).toHaveLength(1);

    if (own) {
      const place = `the ${groupName(own.id)} of ${own.members.length} countries, ${spreadOf(own, data)}.`;
      expect(groupSentence(name, iso3, data)).toContain(` is in ${place}`);
    } else {
      expect(everyPassport.filter((other) => linked(iso3, other))).toEqual([]);
      expect(groupSentence(name, iso3, data)).toMatch(/ has no two-way door without a visa, so it is in no group\.$/);
    }
    expect(groupSentence(name, iso3, data).includes('three of ten runs')).toBe(own !== undefined && own.confidence[iso3] < 0.7);
  });
});

describe('where the members of a group are', () => {
  const everyGroup = data.meta.snapshots.flatMap(({ id }) => (
    (data.communities(id)?.groups ?? []).map(({ id: group, members }) => ({ snapshot: id, group, members }))
  ));

  it.each(everyGroup)('adds up for the $group group of $snapshot', ({ group, members }) => {
    const spread = spreadOf({ id: group, members }, data);
    const only = spread.match(/^all in (?:the )?(\w+)$/);
    if (only) return expect(members.every((iso3) => data.country(iso3).region === only[1])).toBe(true);
    // A part of a continent that the group is named after is counted apart from the rest of the continent.
    const parts: Record<string, string> = { Caribbean: 'Caribbean', 'West Africa': 'Western Africa' };
    const named = Object.keys(parts).filter((part) => spread.includes(part)).map((part) => parts[part]);
    const isIn = (iso3: string, place: string) => {
      const { region, subregion } = data.country(iso3);
      return parts[place] ? subregion === parts[place] : region === place && !named.includes(subregion);
    };
    let [sum, told] = [0, 0];
    for (const part of spread.split(/, | and /)) {
      const [, count, isRest, place] = part.match(/^(\w+) (elsewhere ?)?(?:in (?:the )?([\w ]+))?$/)!;
      const number = Array.from({ length: members.length + 1 }, (_, i) => inWords(i)).indexOf(count);
      if (place) expect(number).toBe(members.filter((iso3) => isIn(iso3, place)).length);
      if (place) expect(isRest !== undefined).toBe(named.some((subregion) => data.countries.some((country) => country.subregion === subregion && country.region === place)));
      if (place) told += number;
      sum += number;
    }
    expect(sum).toBe(members.length);
    expect(told).toBeGreaterThan(members.length / 2);
  });

  it('reads as plain words', () => {
    const spread = (id: string) => spreadOf(data.communities('latest')!.groups.find((group) => group.id === id)!, data);
    expect(spread('west')).toBe('42 in Europe, 15 in the Americas and 15 elsewhere');
    expect(spread('eurasia')).toBe('34 in Asia and nine elsewhere');
    expect(spread('commonwealth')).toBe('25 in Africa, 13 in the Caribbean and 11 elsewhere');
    expect(spread('west-africa')).toBe('14 in West Africa and 10 elsewhere in Africa');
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
    expect(sentence).toContain(own ? `in the ${groupName(own.id)}` : 'is in no group');
    const total = others.length;
    const count = alike.length;
    const groupless = others.filter((other) => !data.groupOf('latest', other)).length;
    expect(/ and (one is|\w+ are) in none\.$/.test(sentence), sentence).toBe(own !== undefined && total > 1 && groupless > 0);
    if (total === 1) expect(sentence).toMatch(count === 1 ? / is in / : / is not in /);
    else if (count === 0) expect(sentence).toContain(`None of the ${inWords(total)} other countries in`);
    else if (count === total && total === 2 && own) expect(sentence).toMatch(/^Both other countries in .* are in the [\w ]+ group with /);
    else if (count === total) expect(sentence).toMatch(new RegExp(`all ${inWords(total)} other countries in`, 'i'));
    else expect(sentence).toMatch(new RegExp(`of the ${inWords(total)} other countries in .*${inWords(count)}|${inWords(count)} of the ${inWords(total)} other countries in`, 'i'));
    expect(sentence).toMatch(/^[A-Z].*\.$/);
  });

  it('are described in plain words', () => {
    expect(neighbourSentence('Türkiye', 'TUR', data)).toMatch(/^Of the \d+ other countries in Western Asia, \d+ are in the Asia group with Türkiye, and .* in none\.$/);
    expect(neighbourSentence('Afghanistan', 'AFG', data)).toMatch(/^Afghanistan is in no group, although .* other countries in Southern Asia are\.$/);
    expect(neighbourSentence('Canada', 'CAN', data)).toBe('The only other country in Northern America is in the Europe group with Canada.');
    // The region has the same name as one of its countries.
    expect(neighbourSentence('Micronesia', 'FSM', data)).toMatch(/other countries in the region of Micronesia, /);
  });
});

describe('names that need an article', () => {
  const withArticle = countries.filter((country) => nameInText(country) !== country.name);

  it('are the plural names, the unions and the republics', () => {
    expect(withArticle.map(({ name }) => name)).toEqual(expect.arrayContaining(['Philippines', 'United States', 'Dominican Republic', 'Gambia']));
    const looksPlural = countries.filter(({ name }) => /^United |Islands$|Republic$/.test(name));
    expect(withArticle).toEqual(expect.arrayContaining(looksPlural));
    expect(nameInText(data.country('COD'))).toBe('DR Congo');
  });

  it.each(everyPassport)('have it in every sentence about %s', (iso3) => {
    const { name, counts } = about(iso3);
    const other = iso3 === 'USA' ? 'PHL' : 'USA';
    const comparing = sceneFor('TUR', { subject: iso3, other, colour: 'comparison' });
    const sentences = [
      ...relationSentences(name, counts), welcomeSentence(name, counts), rankSentence(name, iso3, passports),
      ...yearsSentences(iso3, data).map((sentence) => asRead(sentence, iso3)),
      asRead(schengenSentence(iso3, data), iso3), asRead(flippedSentence(iso3, ['TGO', 'GHA'], data), iso3),
      groupSentence(name, iso3, data), ...doorsBetweenGroups(name, iso3, data), comparisonSentence(iso3, other, 'latest', data),
      ruleInWords(iso3, other, 'latest', data), ruleInWords(other, iso3, 'latest', data), ruleInWords(iso3, iso3, 'latest', data),
      ruleInWords(iso3, other, '2018', data), ruleInWords(other, iso3, '2019', data),
      ...(['both', 'out', 'in', 'neither'] as const).flatMap((relation) => (
        [relationLabel(relation, sceneFor('TUR', { subject: iso3 }), data), comparisonLabel(relation, comparing, data)]
      )),
      relationSummary(everyPassport, sceneFor('TUR', { subject: iso3 }), data),
      ...(['access', 'admission', 'relation', 'comparison'] as const).map((colour) => sceneTitle({ ...comparing, colour }, data)),
    ];
    for (const sentence of sentences) {
      for (const { name: plain } of withArticle) {
        const places = [...sentence.matchAll(new RegExp(`(\\S+ )?${plain}`, 'g'))].map(([, before]) => before);
        expect(places.every((before) => /^the $/i.test(before ?? '')), `${plain} in "${sentence}"`).toBe(true);
      }
    }
  });
});

describe('sceneTitle', () => {
  it('says the month where two snapshots share a year, because their rules differ', () => {
    const title = (snapshot: string) => sceneTitle(sceneFor('TUR', { colour: 'access', snapshot }), data);
    expect(title('2026-02')).toMatch(/, Feb 2026$/);
    expect(title('latest')).toMatch(/, Dec 2026$/);
    expect(title('2018')).toMatch(/, 2018$/);
  });

  it('says that who is let in sets the colour, and what the picture is ordered by', () => {
    const title = (change: object) => sceneTitle(sceneFor('TUR', { colour: 'admission', subject: 'TGO', ...change }), data);
    expect(title({ layout: 'map' })).toMatch(/^The world, coloured by which passports Togo lets in, /);
    expect(title({ layout: 'by-doors' })).toMatch(/^Bars ranked by how many doors each passport opens, coloured by which passports Togo lets in, /);
    expect(title({ layout: 'by-doors', subject: 'DEU' })).toMatch(/coloured by which passports the Schengen countries let in, /);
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

  it('agrees with a count of one', () => {
    expect(comparisonSentence('AGO', 'BTN', 'latest', data, 'in')).toMatch(/^Of the 197 other passports, one is let in by both, /);
    for (const first of ['AFG', 'AGO', 'BTN', 'PRK']) {
      for (const second of everyPassport.filter((iso3) => iso3 !== first)) {
        for (const direction of ['out', 'in'] as const) {
          expect(comparisonSentence(first, second, 'latest', data, direction)).not.toMatch(/\b1 (are|open)/);
        }
      }
    }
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

describe('the years since 2018', () => {
  const change = (iso3: string) => {
    const { noVisa } = passports.passports[iso3];
    return noVisa.at(-1)! - noVisa[0];
  };
  const largest = Math.max(...everyPassport.map(change));
  const smallest = Math.min(...everyPassport.map(change));

  it.each(everyPassport)('start with the line of %s, and name each record once', (iso3) => {
    const [own, records] = yearsSentences(iso3, data).map((sentence) => asRead(sentence, iso3));
    const { noVisa } = passports.passports[iso3];
    expect(own).toContain(`The orange line is ${nameInText(data.country(iso3))}`);
    expect(own).toContain(`${noVisa.at(-1)}`);
    expect(own.includes('the largest gain')).toBe(change(iso3) === largest);
    expect(own.includes('the largest loss')).toBe(change(iso3) === smallest);
    expect(records.includes(' gained the most')).toBe(change(iso3) !== largest);
    expect(records.includes(' lost the most')).toBe(change(iso3) !== smallest);
    const losers = everyPassport.filter((code) => change(code) < 0).length;
    expect(`${own} ${records}`).toContain(`one of only ${inWords(losers)}`);
  });
});

describe('the doors of Schengen for the reader', () => {
  const members = countries.filter(({ schengen }) => schengen).map(({ iso3 }) => iso3);
  const rankWith = (iso3: string, doors: number) => 1 + everyPassport.filter((other) => other !== iso3 && data.openDoors('latest', other) > doors).length;

  it.each(everyPassport)('are counted for %s', (iso3) => {
    const sentence = asRead(schengenSentence(iso3, data), iso3);
    const { out, rank } = passports.passports[iso3];
    const opened = members.filter((place) => place !== iso3 && data.opensDoor(data.access('latest', iso3, place))).length;
    if (members.includes(iso3)) {
      expect(opened).toBe(28);
      expect(sentence).toMatch(/ is one of the 29, and its passport opens the other 28\.$/);
    } else if (opened === 29) {
      expect(sentence).toMatch(/^A passport from .* opens all 29\. /);
      expect(sentence).toContain(`Without them, and nothing else changed, it would open ${out - 29} doors`);
      expect(sentence).toMatch(new RegExp(`number ${rankWith(iso3, out - 29)}\\.$`));
    } else {
      expect(opened).toBe(0);
      expect(sentence).toMatch(/^A passport from .* opens none of the 29\. /);
      expect(sentence).toContain(`With them, and nothing else changed, it would open ${out + 29} doors`);
      expect(sentence).toMatch(new RegExp(`from number ${rank} to number ${rankWith(iso3, out + 29)}\\.$`));
    }
  });
});

describe('the places that turn the ranking round, for the reader', () => {
  const hosts = (findings['flipped-hosts'].detail as { flipped: { iso3: string }[] }).flipped.map(({ iso3 }) => iso3);

  it.each(everyPassport)('are counted for %s', (iso3) => {
    const sentence = asRead(flippedSentence(iso3, hosts, data), iso3);
    const opened = hosts.filter((host) => host !== iso3 && data.opensDoor(data.access('latest', iso3, host))).length;
    if (hosts.includes(iso3)) expect(sentence).toMatch(new RegExp(` is one of the 17, and its passport opens ${inWords(opened)} of the other 16\\.$`));
    else expect(sentence).toMatch(new RegExp(`^A passport from .* opens ${opened === 0 ? 'none' : inWords(opened)} of the 17\\.$`));
  });
});

describe('dateNote', () => {
  it('speaks up only when a date cannot answer the usual question', () => {
    expect(dateNote('latest', data)).toBe('');
    expect(dateNote('2025', data)).toBe('');
    expect(dateNote('2021', data)).toMatch(/^On .* 2021 many borders were closed by the pandemic, which hides the usual rules\.$/);
    expect(dateNote('2018', data)).toMatch(/e-visas together with visas on arrival/);
  });

  it.each(meta.snapshots.map(({ id }) => id))('uses no insider words for %s', (id) => {
    expect(dateNote(id, data)).toMatch(/^([A-Z].*\.)?$/);
    expect(dateNote(id, data)).not.toMatch(/corridor|snapshot|json|undefined|\bwe\b/i);
  });
});

describe('nameInText', () => {
  it('adds the article that a name needs inside a sentence', () => {
    expect(nameInText(data.country('USA'))).toBe('the United States');
    expect(nameInText(data.country('TUR'))).toBe('Türkiye');
  });
});
