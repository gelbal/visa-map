// ABOUTME: Tests that the licences of everything from others ship with the site, word for word.
// ABOUTME: Compares the file in public/ with the packages that end up in the build.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const shipped = readFileSync('public/third-party-licences.txt', 'utf8');

describe('third-party-licences.txt', () => {
  it.each(['svelte', 'd3-geo', 'd3-array', 'topojson-client', 'world-atlas', '@fontsource-variable/overpass'])('has the licence of %s', (name) => {
    const folder = `node_modules/${name}`;
    const file = readdirSync(folder).find((entry) => entry.startsWith('LICENSE'))!;
    expect(shipped).toContain(readFileSync(`${folder}/${file}`, 'utf8').trim());
  });

  it('names the sources of the data', () => {
    for (const name of ['passport-index-dataset', 'passport-index-data', 'Wikipedia', 'World Bank', 'Natural Earth']) expect(shipped).toContain(name);
  });
});
