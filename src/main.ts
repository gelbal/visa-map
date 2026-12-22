// ABOUTME: Starts the page: loads the data, reads the place from the URL and brings the prerendered story to life.
// ABOUTME: If the data cannot be loaded, the story stays readable, the page says so and the error shows in the console.
import { hydrate } from 'svelte';
import App from './App.svelte';
import { loadSite } from './data/load.ts';
import { steps } from './scene/steps.ts';
import { readUrl } from './scene/url.ts';
import './styles/site.css';

let hasMoved = false;
for (const type of ['wheel', 'touchmove', 'keydown']) addEventListener(type, () => (hasMoved = true), { once: true, passive: true });

const site = await loadSite(import.meta.env.BASE_URL).catch((error) => {
  const notice = Object.assign(document.createElement('p'), {
    className: 'load-error',
    role: 'alert',
    textContent: 'The pictures could not be loaded. The story reads without them, and loading the page again may bring them back.',
  });
  document.body.append(notice);
  throw error;
});
const stepIds = steps.map((step) => step.id);
const place = readUrl(location.href, stepIds, (iso3) => site.data.has(iso3));

hydrate(App, {
  target: document.querySelector('#app')!,
  props: { site, place: { ...place, cameFrom: history.state?.cameFrom } },
});

// The names of the reader's country and the typeface change the height of the text above a linked step,
// so it is found again, unless the reader has already moved on.
await document.fonts.ready;
if (place.step && !hasMoved) document.getElementById(place.step)!.scrollIntoView();
