// ABOUTME: Tests the questions the site asks of the real data, against the files the pipeline wrote.
// ABOUTME: Also checks that those files keep to docs/data-contract.md.
import { describe, expect, it } from 'vitest';
import { Dataset, LEAST_CONFIDENCE } from '../../src/data/dataset.ts';
import { communities, countries, findings, matrices, meta, passports } from './real-data.ts';

const data = new Dataset({ meta, countries, matrices, communities });
const codes = countries.map((country) => country.iso3);

describe('the cutoff for standing between groups', () => {
  it('is the one that the pipeline used', () => {
    expect(LEAST_CONFIDENCE).toBe(findings['method-confidence-cutoff'].value);
  });
});

describe('public/data', () => {
  it('orders countries and matrices the same way', () => {
    expect(matrices.order).toEqual(codes);
  });

  it('has a square matrix of known codes for every snapshot', () => {
    const known = new Set<string>(meta.categories.map((category) => category.code));
    for (const { id } of meta.snapshots) {
      const rows = matrices.snapshots[id];
      expect(rows, id).toHaveLength(codes.length);
      rows.forEach((row, i) => {
        expect(row).toHaveLength(codes.length);
        expect([...row].filter((code) => !known.has(code))).toEqual([]);
        expect(row[i]).toBe('-');
      });
    }
  });
});

describe('Dataset', () => {
  it('resolves the latest snapshot', () => {
    expect(data.snapshotId('latest')).toBe(meta.latestSnapshot);
    expect(data.snapshotId('no-such-snapshot')).toBe(meta.latestSnapshot);
    expect(data.snapshotId(meta.snapshots[0].id)).toBe(meta.snapshots[0].id);
  });

  it('reads one requirement by passport and destination', () => {
    expect(data.access('latest', 'DEU', 'DEU')).toBe('-');
    expect(data.access('latest', 'DEU', 'FRA')).toBe('F');
  });

  it('counts open doors in both directions', () => {
    const total = (count: (iso3: string) => number) => codes.reduce((sum, iso3) => sum + count(iso3), 0);
    expect(total((iso3) => data.openDoors('latest', iso3))).toBe(total((iso3) => data.welcome('latest', iso3)));
    expect(data.openDoors('latest', 'JPN')).toBeGreaterThan(data.openDoors('latest', 'AFG'));
  });

  it('sorts destinations into queues that hold every other country once', () => {
    const queues = data.queues('latest', 'TUR');
    expect(queues.flatMap((queue) => queue.members).sort()).toEqual(codes.filter((code) => code !== 'TUR').sort());
    expect(queues.map((queue) => queue.code).join('')).toMatch(/^F?A?T?E?R?N?$/);
  });

  const sizes = (passport: string, snapshot = 'latest') =>
    Object.fromEntries(data.relations(snapshot, passport).map(({ relation, members }) => [relation, members.length]));

  it('compares both directions of every pair the way the pipeline does', () => {
    const totals = { both: 0, oneWay: 0, neither: 0 };
    for (const passport of codes) {
      const { both, out, in: into, neither } = sizes(passport);
      expect(both + out).toBe(data.openDoors('latest', passport));
      expect(both + into).toBe(data.welcome('latest', passport));
      totals.both += both / 2;
      totals.oneWay += (out + into) / 2;
      totals.neither += neither / 2;
    }
    const { mutual, oneWay, closed } = findings['one-way-pairs'].detail as Record<string, number>;
    expect(totals).toEqual({ both: mutual, oneWay, neither: closed });
  });

  it('keeps an empty relation, because nobody is an answer too', () => {
    expect(sizes('AFG')).toMatchObject({ both: 0, in: 0 });
    expect(sizes('DEU')).toMatchObject({ in: 0 });
    expect(sizes('KEN')).toMatchObject({ out: 0 });
    expect(sizes('PSE').in).toBeGreaterThan(sizes('PSE').out);
    for (const count of Object.values(sizes('TUR'))) expect(count).toBeGreaterThan(10);
  });

  it('says it does not know when either direction is unclear', () => {
    expect(sizes('TUR')).not.toHaveProperty('unknown');
    expect(sizes('TUR', '2018').unknown).toBeGreaterThan(0);
    const [unclear] = data.relations('2018', 'TUR').find(({ relation }) => relation === 'unknown')!.members;
    const answers = [data.access('2018', 'TUR', unclear), data.access('2018', unclear, 'TUR')];
    expect(answers.map((code) => data.opensDoor(code))).toContain(null);
  });

  it('counts the same for every passport as passports.json', () => {
    for (const [iso3, counts] of Object.entries(passports.passports)) {
      const { both, out, in: into, neither } = sizes(iso3);
      expect({ both, onlyOut: out, onlyIn: into, neither }).toEqual({
        both: counts.both, onlyOut: counts.onlyOut, onlyIn: counts.onlyIn, neither: counts.neither,
      });
      expect(data.noVisaSeries(iso3).map(({ value }) => value)).toEqual(counts.noVisa);
    }
  });

  it('compares what two passports open, without the two countries themselves', () => {
    const comparison = data.comparison('latest', 'TUR', 'DEU', 'out');
    const members = Object.fromEntries(comparison.map((group) => [group.relation, group.members]));
    expect(members.both.length + members.out.length).toBe(data.openDoors('latest', 'TUR') - Number(data.opensDoor(data.access('latest', 'TUR', 'DEU'))));
    expect(members.both).toContain('JPN');
    expect(Object.values(members).flat()).toHaveLength(codes.length - 2);
  });
});
