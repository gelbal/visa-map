// ABOUTME: Tests that the story can only quote numbers that exist in the data files.
// ABOUTME: The story is rendered at build time, so these errors stop a build.
import { describe, expect, it } from 'vitest';
import { inFull, StoryFacts } from '../../src/data/story-facts.ts';
import { corrections, countries, findings, passports } from './real-data.ts';

const facts = new StoryFacts({ findings, passports, corrections });

describe('StoryFacts', () => {
  it('quotes findings by id', () => {
    expect(facts.number('passport-count')).toBe(countries.length);
    expect(facts.percent('one-way-pairs')).toMatch(/^\d+%$/);
    expect(Number.parseInt(facts.atLeast('group-robustness'))).toBeLessThanOrEqual(facts.number('group-robustness'));
    expect(countries.map(({ iso3 }) => iso3)).toContain(facts.first('biggest-climber').iso3);
    expect(facts.changedOn(corrections[0].id)).toBe(inFull(corrections[0].effective));
  });

  it('fails on an unknown id instead of leaving a gap', () => {
    expect(() => facts.number('no-such-finding')).toThrow('findings.json has no "no-such-finding"');
    expect(() => facts.number('toString')).toThrow('toString');
    expect(() => facts.passport('XXX')).toThrow('XXX');
    expect(() => facts.changedOn('no-such-change')).toThrow('no-such-change');
  });

  it('writes dates in full', () => {
    expect(inFull('2026-02-17')).toBe('17 February 2026');
  });
});
