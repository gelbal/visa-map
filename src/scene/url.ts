// ABOUTME: Reads and writes the reader's place as a URL, so any view can be shared or bookmarked.
// ABOUTME: The hash is the story step (a plain anchor); the query holds the reader's passport, the one they compare it with and any detour.
import type { Iso3 } from '../data/contract.ts';
import { isRegionId } from '../geometry/regions.ts';
import { baseScene, colours, directions, layouts, sceneFor, type Scene } from './scene.ts';
import { EXPLORER } from './steps.ts';
import type { Place } from './store.svelte.ts';

const OWN_PARAMETERS = ['passport', 'compare', 'country', 'with', 'layout', 'colour', 'direction', 'snapshot', 'focus', 'spotlight'];

export function writeUrl(current: string, { step, reader, detour, compared }: Place): string {
  const url = new URL(current);
  for (const name of OWN_PARAMETERS) url.searchParams.delete(name);

  if (reader) url.searchParams.set('passport', reader);
  if (compared) url.searchParams.set('compare', compared);
  if (detour) {
    url.searchParams.set('layout', detour.layout);
    if (detour.subject !== detour.reader) url.searchParams.set('country', detour.subject);
    if (detour.other) url.searchParams.set('with', detour.other);
    if (detour.colour !== baseScene.colour) url.searchParams.set('colour', detour.colour);
    if (detour.direction !== baseScene.direction) url.searchParams.set('direction', detour.direction);
    if (detour.snapshot !== baseScene.snapshot) url.searchParams.set('snapshot', detour.snapshot);
    if (detour.focus !== baseScene.focus) url.searchParams.set('focus', detour.focus);
    if (detour.spotlight.length > 0) url.searchParams.set('spotlight', detour.spotlight.join('.'));
  }
  url.hash = step ?? '';
  return url.href;
}

/**
 * Values that mean nothing to the site, as in a mistyped link, are ignored. So is a detour on a step of the story: only
 * the explorer has any, and a link out of it that opens in another tab still carries the reader's last picture.
 */
export function readUrl(href: string, stepIds: string[], isPassport: (iso3: string) => boolean): Place {
  const { searchParams: query, hash } = new URL(href);
  const step = stepIds.find((id) => id === hash.slice(1)) ?? null;
  const passportIn = (name: string) => {
    const iso3 = (query.get(name) ?? '').toUpperCase();
    return isPassport(iso3) ? iso3 : null;
  };
  const reader = passportIn('passport');
  const detour = step === EXPLORER ? readDetour(query, reader ?? baseScene.reader, isPassport) : null;
  return { step, reader, detour, compared: passportIn('compare') };
}

function readDetour(query: URLSearchParams, reader: Iso3, isPassport: (iso3: string) => boolean): Scene | null {
  const layout = layouts.find((name) => name === query.get('layout'));
  if (!layout) return null;
  const focus = query.get('focus');
  const country = query.get('country') ?? '';
  const other = query.get('with') ?? '';
  return sceneFor(reader, {
    layout,
    colour: colours.find((name) => name === query.get('colour')) ?? baseScene.colour,
    subject: isPassport(country) ? country : reader,
    other: isPassport(other) ? other : null,
    direction: directions.find((name) => name === query.get('direction')) ?? baseScene.direction,
    snapshot: query.get('snapshot') ?? baseScene.snapshot,
    focus: isRegionId(focus) ? focus : baseScene.focus,
    spotlight: (query.get('spotlight') ?? '').split('.').filter(isPassport),
  });
}
