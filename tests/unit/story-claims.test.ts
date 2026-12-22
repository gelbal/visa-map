// ABOUTME: Checks every country that the story names against the data, so a correction cannot leave a false sentence behind.
// ABOUTME: Tests what the copy claims about a country, never the exact numbers, which belong to the data.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { GroupChanges } from '../../src/data/contract.ts';
import { Dataset } from '../../src/data/dataset.ts';
import { FIRST_YEAR, LATEST } from '../../src/scene/scene.ts';
import { GROUP_OF_2014 } from '../../src/scene/steps.ts';
import { communities, corrections, countries, findings, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const story = readFileSync('src/components/Story.svelte', 'utf8');
const doors = (iso3: string) => data.openDoors(LATEST, iso3);
const letIn = (iso3: string) => data.welcome(LATEST, iso3);
const everyone = countries.length - 1;
const middle = findings['median-passport'].value as number;
const { moved, changes, closeCalls } = findings['groups-then-and-now'].detail as unknown as GroupChanges;
const moveOf = (iso3: string) => moved.find((move) => move.iso3 === iso3);
const GULF = ['ARE', 'BHR', 'KWT', 'OMN', 'QAT', 'SAU'];

describe('the story', () => {
  it('can say that Afghanistan has the fewest doors', () => {
    expect(Math.min(...data.codes.map(doors))).toBe(doors('AFG'));
  });

  it('can say that Singapore would be first without visas on arrival', () => {
    const noVisa = (iso3: string) => data.codes.filter((place) => ['F', 'T'].includes(data.access(LATEST, iso3, place))).length;
    const others = data.codes.filter((iso3) => iso3 !== 'SGP');
    expect(noVisa('SGP')).toBeGreaterThan(Math.max(...others.map(noVisa)));
  });

  it('can place India, China, Pakistan and Nigeria below the middle passport', () => {
    for (const iso3 of ['IND', 'CHN', 'PAK', 'NGA']) expect(doors(iso3), iso3).toBeLessThan(middle);
  });

  it('can name places that let in everyone or nobody, and both kinds of passport among the first', () => {
    for (const iso3 of ['BDI', 'TUV', 'WSM', 'KEN']) expect(letIn(iso3), iso3).toBe(everyone);
    for (const iso3 of ['AFG', 'PRK', 'TKM']) expect(letIn(iso3), iso3).toBe(0);
    expect(doors('BDI')).toBeLessThan(middle);
    for (const iso3 of ['TUV', 'WSM']) expect(doors(iso3), iso3).toBeGreaterThan(middle);
  });

  it('can date the visas between Montenegro and Türkiye', () => {
    const change = (id: string) => corrections.find((correction) => correction.id === id)!;
    expect(change('montenegro-ends-exemptions')).toMatchObject({ destination: 'MNE', code: 'R' });
    expect(change('montenegro-ends-exemptions').passports).toContain('TUR');
    expect(change('turkiye-requires-visa-from-montenegro')).toMatchObject({ destination: 'TUR', passports: ['MNE'] });
    expect(GROUP_OF_2014).toEqual(expect.arrayContaining(['TUR', 'MNE', 'THA', 'PHL']));
    expect(GROUP_OF_2014).toHaveLength(11);
  });

  it('can say that numbers of doors give much of the one-way pattern, and not the two-way doors inside groups', () => {
    const value = (id: string) => findings[id].value as number;
    expect(value('one-way-share-inside')).toBeLessThan(value('one-way-share-inside-chance') * 0.67);
    expect(Math.abs(value('one-way-share-between') - value('one-way-share-between-chance'))).toBeLessThan(5);
    const { chance } = findings['one-way-favours-more-doors'].detail as { chance: number };
    expect(Math.abs(value('one-way-favours-more-doors') - chance)).toBeLessThan(5);
    // The pattern goes a little beyond chance, so the story may not say that numbers explain all of it.
    expect(value('one-way-share-between')).toBeGreaterThan((findings['one-way-share-between-chance'].detail as { highest: number }).highest);
    expect(story).not.toMatch(/groups only tell|follows\s+from the number/);
  });

  it('can say that the scattered group of 2014 stands in several groups, on the rules of 2014 and on those of today', () => {
    for (const snapshot of [FIRST_YEAR, LATEST]) {
      const parts = data.split(snapshot, GROUP_OF_2014);
      expect(parts.length, snapshot).toBeGreaterThan(1);
      expect(parts.flatMap(({ members }) => members).toSorted(), snapshot).toEqual(GROUP_OF_2014.toSorted());
    }
  });

  it('can say that the scattered group does not return, however the unclear rules of 2014 are read', () => {
    const { inOtherReadings } = findings['scattered-group-2014'].detail as { inOtherReadings: number[][] };
    expect(inOtherReadings).toHaveLength(3);
    for (const parts of inOtherReadings) expect(parts.length).toBeGreaterThan(1);
  });

  it('can say that Montenegro and Türkiye are the only pair among the eleven that was open both ways in 2014 and is not today', () => {
    const linked = (year: string, a: string, b: string) => [[a, b], [b, a]].every(([from, to]) => ['F', 'T'].includes(data.access(year, from, to)));
    const wasOpen = (a: string, b: string) => linked(FIRST_YEAR, a, b) && !linked(LATEST, a, b);
    const pairs = GROUP_OF_2014.flatMap((a, i) => GROUP_OF_2014.slice(i + 1).map((b) => [a, b])).filter(([a, b]) => wasOpen(a, b));
    expect(pairs).toEqual([['MNE', 'TUR']]);
    // Albania and Thailand opened to each other in between and closed again, so the story may not say that nothing has opened.
    expect(linked('2026-02', 'ALB', 'THA')).toBe(true);
    expect(linked(LATEST, 'ALB', 'THA')).toBe(false);
    expect(story).not.toMatch(/none has opened/);
  });

  it('can call the moves of Ukraine, the Philippines and Thailand close calls', () => {
    for (const iso3 of ['UKR', 'PHL', 'THA']) expect(moveOf(iso3), iso3).toMatchObject({ robust: false });
  });

  it('can say that the Gulf states, and India, Nepal and Bhutan, had groups of their own in 2014', () => {
    for (const bloc of [GULF, ['BTN', 'IND', 'NPL']]) expect(data.groupOf(FIRST_YEAR, bloc[0])!.members.toSorted()).toEqual(bloc.toSorted());
  });

  it('names as moved only countries whose move passes every check', () => {
    for (const iso3 of [...GULF, 'CHN']) expect(moveOf(iso3), iso3).toMatchObject({ to: 'eurasia', robust: true });
    for (const iso3 of ['MHL', 'PLW', 'TON', 'TUV', 'WSM', 'TLS']) expect(moveOf(iso3), iso3).toMatchObject({ to: 'west', robust: true });
  });

  it('can say that Ukraine sits between two groups, and that taking back one change puts it where it was', () => {
    expect(moveOf('UKR')).toMatchObject({ from: 'eurasia', to: 'west', robust: false });
    expect(closeCalls).toContain('UKR');
    expect(data.isBetweenGroups(LATEST, 'UKR')).toBe(true);
    const [change] = changes.filter(({ id }) => moveOf('UKR')!.drivenBy.includes(id));
    expect(change.effective).toBe('2017-06-11');
    expect(change.destinations).toEqual(expect.arrayContaining(['DEU', 'FRA', 'NLD']));
  });

  it('can say that nearly one country in four has changed groups, and counts them as the data does', () => {
    const changed = data.codes.filter((iso3) => data.groupOf(FIRST_YEAR, iso3)?.id !== data.groupOf(LATEST, iso3)?.id);
    expect(changed).toEqual(moved.map(({ iso3 }) => iso3).toSorted((x, y) => data.codes.indexOf(x) - data.codes.indexOf(y)));
    expect(changed.length / data.codes.length).toBeGreaterThan(0.2);
    expect(changed.length / data.codes.length).toBeLessThan(0.25);
  });

  it('can say that open doors mostly go both ways inside a group and one way between groups', () => {
    const doorsIn = (id: string) => findings[id].detail as { mutual: number; oneWay: number };
    expect(doorsIn('one-way-share-inside').mutual).toBeGreaterThan(doorsIn('one-way-share-inside').oneWay);
    expect(doorsIn('one-way-share-between').oneWay).toBeGreaterThan(2 * doorsIn('one-way-share-between').mutual);
  });

  it('never credits a group with one-way doors, and never holds up Djibouti as an example', () => {
    expect(story).not.toContain('one-way-favours-largest-group');
    expect(story).not.toMatch(/Djibouti|'DJI'/);
  });

  it('keeps to the words agreed for the page', () => {
    const copy = story.slice(story.indexOf('</script>'), story.indexOf('<style>'));
    expect(copy).not.toMatch(/—|corridor|modularity|snapshot|stronger|weaker|powerful/i);
  });
});
