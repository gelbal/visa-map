// ABOUTME: Checks every country that the story names against the data, so a correction cannot leave a false sentence behind.
// ABOUTME: Tests what the copy claims about a country, never the exact numbers, which belong to the data.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Dataset } from '../../src/data/dataset.ts';
import { groupName } from '../../src/data/facts.ts';
import { LATEST } from '../../src/scene/scene.ts';
import { communities, corrections, countries, findings, matrices, meta } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const story = readFileSync('src/components/Story.svelte', 'utf8');
const doors = (iso3: string) => data.openDoors(LATEST, iso3);
const letIn = (iso3: string) => data.welcome(LATEST, iso3);
const everyone = countries.length - 1;
const halfway = findings['median-passport'].value as number;

describe('the story', () => {
  it('can say that Afghanistan has the fewest doors', () => {
    expect(Math.min(...data.codes.map(doors))).toBe(doors('AFG'));
  });

  it('can say that Singapore would be first without visas on arrival', () => {
    const noVisa = (iso3: string) => data.codes.filter((place) => ['F', 'T'].includes(data.access(LATEST, iso3, place))).length;
    const others = data.codes.filter((iso3) => iso3 !== 'SGP');
    expect(noVisa('SGP')).toBeGreaterThan(Math.max(...others.map(noVisa)));
  });

  it('can place India, China, Pakistan and Nigeria in the lower half', () => {
    for (const iso3 of ['IND', 'CHN', 'PAK', 'NGA']) expect(doors(iso3), iso3).toBeLessThan(halfway);
  });

  it('can name places that let in everyone or nobody, and both kinds of passport among the first', () => {
    for (const iso3 of ['BDI', 'TUV', 'WSM', 'KEN']) expect(letIn(iso3), iso3).toBe(everyone);
    for (const iso3 of ['AFG', 'PRK', 'TKM']) expect(letIn(iso3), iso3).toBe(0);
    expect(doors('BDI')).toBeLessThan(halfway);
    for (const iso3 of ['TUV', 'WSM']) expect(doors(iso3), iso3).toBeGreaterThan(halfway);
  });

  it('can date the visas between Montenegro and Türkiye', () => {
    const change = (id: string) => corrections.find((correction) => correction.id === id)!;
    expect(change('montenegro-ends-exemptions')).toMatchObject({ destination: 'MNE', code: 'R' });
    expect(change('montenegro-ends-exemptions').passports).toContain('TUR');
    expect(change('turkiye-requires-visa-from-montenegro')).toMatchObject({ destination: 'TUR', passports: ['MNE'] });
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

  it('can say that most countries in a group are in the one their region is in, and name some that are not', () => {
    const { exceptions, ties } = findings['groups-on-the-map'].detail as { exceptions: { iso3: string; group: string; robust: boolean }[]; ties: string[] };
    expect(findings['groups-on-the-map'].value).toBeGreaterThan(75);
    for (const [iso3, group] of [['ISR', 'west'], ['SGP', 'commonwealth'], ['BGD', 'commonwealth'], ['EGY', 'eurasia']]) {
      expect(exceptions.find((exception) => exception.iso3 === iso3), iso3).toMatchObject({ group, robust: true });
      expect(ties).not.toContain(data.country(iso3).subregion);
    }
  });

  it('can say which part of the world most of each group’s region is', () => {
    const mostOf = (places: string[], id: string) => {
      const grouped = data.countries.filter(({ region, subregion }) => places.includes(region) || places.includes(subregion));
      return grouped.filter(({ iso3 }) => data.groupOf(LATEST, iso3)?.id === id).length / grouped.length;
    };
    expect(mostOf(['Europe'], 'west')).toBeGreaterThan(0.5);
    expect(mostOf(['Eastern Africa', 'Southern Africa'], 'commonwealth')).toBeGreaterThan(0.5);
    expect(mostOf(['Asia'], 'eurasia')).toBeGreaterThan(0.5);
  });

  it('calls the groups by the colours they have', () => {
    const named = (id: string) => groupName(id).split(' ')[0].toLowerCase();
    expect(story).toContain(`Israel is in the ${named('west')} group`);
    expect(story).toMatch(new RegExp(`Singapore and Bangladesh are in the ${named('commonwealth')}\\s+one`));
    expect(story).toContain(`Egypt is in the ${named('eurasia')} one`);
    expect(story).toContain(`Japan is in the ${named('west')} group and China in the ${named('eurasia')} one`);
    expect(story).toMatch(new RegExp(`Brazil and Peru\\s+are in the ${named('eurasia')} group, and most others in the ${named('west')} one`));
  });

  it('can say that some regions are divided, and that the number of groups depends on the settings', () => {
    const idsIn = (subregion: string) => new Set(data.codes.filter((iso3) => data.country(iso3).subregion === subregion).map((iso3) => data.groupOf(LATEST, iso3)?.id));
    const divided = [...new Set(data.countries.map(({ subregion }) => subregion))].filter((subregion) => idsIn(subregion).size > 1);
    expect(divided).toEqual(expect.arrayContaining(['Eastern Asia', 'South America']));
    const { variants } = findings['group-robustness'].detail as { variants: { groupSizes: number[] }[] };
    expect(Math.min(...variants.map(({ groupSizes }) => groupSizes.length))).toBe(3);
    expect(Math.max(...variants.map(({ groupSizes }) => groupSizes.length))).toBe(19);
  });

  it('can say that South America is split, and that Brazil and Peru are close calls', () => {
    const { exceptions } = findings['groups-on-the-map'].detail as { exceptions: { iso3: string; around: string; robust: boolean }[] };
    const groupsOf = data.codes.filter((iso3) => data.country(iso3).subregion === 'South America').map((iso3) => [iso3, data.groupOf(LATEST, iso3)?.id]);
    expect(groupsOf.filter(([, group]) => group === 'eurasia').map(([iso3]) => iso3)).toEqual(['BOL', 'BRA', 'PER']);
    expect(groupsOf.filter(([, group]) => group === 'west').length).toBeGreaterThan((groupsOf.length - 3) / 2);
    for (const iso3 of ['BRA', 'PER']) {
      expect(exceptions.find((exception) => exception.iso3 === iso3), iso3).toMatchObject({ around: 'west', robust: false });
      // Not a matter of chance between runs, so it has to be the settings that move them.
      expect(data.isBetweenGroups(LATEST, iso3), iso3).toBe(false);
    }
  });

  it('can say that Eastern Asia is split between two groups', () => {
    const { ties } = findings['groups-on-the-map'].detail as { ties: string[] };
    expect(ties).toEqual(['Eastern Asia']);
    for (const [iso3, group] of [['JPN', 'west'], ['TWN', 'west'], ['CHN', 'eurasia'], ['MNG', 'eurasia']]) {
      expect(data.country(iso3).subregion).toBe('Eastern Asia');
      expect(data.groupOf(LATEST, iso3)!.id, iso3).toBe(group);
      expect(data.isBetweenGroups(LATEST, iso3), iso3).toBe(false);
    }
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

  it.each(['Story', 'Explorer', 'EndMatter', 'Opening'])('speaks for one person and gives no instructions in %s', (name) => {
    const file = readFileSync(`src/components/${name}.svelte`, 'utf8');
    const copy = file.slice(file.lastIndexOf('</script>'), file.indexOf('<style>')).replace(/<!--.*?-->/gs, '');
    expect(copy).not.toMatch(/\b(we|our|ours|us)\b/i);
    expect(copy).not.toMatch(/point at|\btap\b|\bpress (a|the|it)\b|\bclick (a|on|the|it)\b|\bhover over\b/i);
    expect(copy).not.toMatch(/collected on|We checked until/i);
  });
});
