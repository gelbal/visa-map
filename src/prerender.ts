// ABOUTME: Vite plugin that renders the page into index.html, with its numbers, in development and in builds.
// ABOUTME: Readers without JavaScript, search engines and link previews all get the full text.
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { readFileSync } from 'node:fs';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { runnerImport, type Plugin } from 'vite';
import { Dataset } from './data/dataset.ts';
import type { Site } from './data/load.ts';

const PLACEHOLDER = '<!--story-->';

export function prerender(): Plugin {
  return {
    name: 'prerender-story',
    transformIndexHtml: {
      order: 'pre',
      async handler(html, { path }) {
        // The 2014 page under legacy/ passes through here in development.
        if (path !== '/index.html') return html;
        const { module } = await runnerImport<{ default: Component<{ site: Site }> }>('/src/App.svelte', {
          // The client build already ships the styles; here only the markup is needed.
          plugins: [svelte({ emitCss: false, compilerOptions: { css: 'external' } })],
        });
        const { head, body } = render(module.default, { props: { site: readSite() } });
        if (!html.includes(PLACEHOLDER)) throw new Error(`index.html has no ${PLACEHOLDER} to fill`);
        return html.replace(PLACEHOLDER, body).replace('</head>', `${head}</head>`);
      },
    },
  };
}

function readSite(): Site {
  const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
  const file = (name: string) => read(`public/data/${name}.json`);
  return {
    data: new Dataset({ meta: file('meta'), countries: file('countries'), matrices: file('matrices'), communities: file('communities') }),
    findings: file('findings'),
    passports: file('passports'),
    corrections: file('corrections'),
    topology: read('src/geometry/world.topo.json'),
  };
}
