// ABOUTME: Tests the first screen in a real browser: its three pictures, moving between them, and reading the bars.
// ABOUTME: Covers what may never happen: a name on the wrong bar, a move that cannot be stopped, a passport picked by accident.
import { tick } from 'svelte';
import { beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../../../src/styles/site.css';
import Opening from '../../../src/components/Opening.svelte';
import { palette } from '../../../src/colour/palette.ts';
import type { Dataset } from '../../../src/data/dataset.ts';
import { loadSite } from '../../../src/data/load.ts';
import { FIRST_HOLD, HOLD } from '../../../src/scene/opening-show.svelte.ts';
import { LATEST } from '../../../src/scene/scene.ts';

let data: Dataset;
beforeAll(async () => {
  data = (await loadSite('/')).data;
  document.body.style.margin = '0';
});
beforeEach(() => page.viewport(1280, 800));

async function renderOpening(passport = 'TUR', reader: string | null = null) {
  const onpick = vi.fn();
  const { container, rerender } = await render(Opening, { data, reader, passport, step: 'choose', onpick });
  return { onpick, container, follow: (iso3: string) => rerender({ passport: iso3 }) };
}

const slider = () => page.getByRole('slider');
const choose = (name: string) => page.getByRole('radio', { name }).click({ force: true });
const box = (element: Element) => element.getBoundingClientRect();
const bar = (iso3: string) => document.querySelectorAll('header svg rect')[data.codes.indexOf(iso3)];
const middle = (iso3: string) => box(bar(iso3)).x + box(bar(iso3)).width / 2;
const tag = () => document.querySelector('header .tag.own')!;
const caption = () => [...document.querySelectorAll('header .captions p')].filter((text) => text.checkVisibility({ visibilityProperty: true })).map((text) => text.textContent);
const pointedTag = () => document.querySelector('header .tag:not(.own)');
/** Moves that the browser is running now. A finished one is gone from the list. */
const moves = () => document.getAnimations().filter((animation) => animation instanceof CSSTransition && (animation.effect as KeyframeEffect).target?.closest('header .bars'));
const isOver = (label: Element, iso3: string) => box(label).left <= middle(iso3) + 1 && middle(iso3) - 1 <= box(label).right;

function point(iso3: string, type = 'pointermove', pointerType = 'mouse') {
  const { bottom } = box(bar('TUR'));
  const target = document.querySelector('header .bars')!;
  target.dispatchEvent(new PointerEvent(type, { clientX: middle(iso3), clientY: bottom - 5, pointerType, bubbles: true }));
}

test('starts still, with the name and the count of the reader’s passport on its own bar', async () => {
  await renderOpening('KEN');
  expect(moves()).toEqual([]);
  expect(tag().textContent).toMatch(new RegExp(`Kenya\\s+opens ${data.openDoors(LATEST, 'KEN')} doors`));
  expect(isOver(tag(), 'KEN')).toBe(true);
  expect(box(tag()).bottom).toBeLessThan(box(bar('KEN')).top);
  expect(bar('KEN').getAttribute('fill')).toBe(palette.selected);
});

test('the bars glide to the picture that the reader chooses, and its caption and names come along', async () => {
  await renderOpening();
  const before = box(bar('IND'));
  await choose('People');
  await expect.poll(() => moves().length).toBeGreaterThan(100);
  expect(tag().textContent).toMatch(/Türkiye\s+opens \d+ doors, [\d.]+ million people/);
  await expect.element(page.getByText('Most doors')).toBeVisible();
  await expect.poll(() => moves().length, { timeout: 4000 }).toBe(0);
  expect(box(bar('IND')).width).toBeGreaterThan(before.width * 10);
  expect(box(bar('IND')).height).toBeCloseTo(before.height, 0);
  await choose('Groups');
  for (const name of ['Europe', 'Africa and Caribbean', 'Asia', 'West Africa']) await expect.element(page.getByText(name, { exact: true })).toBeVisible();
});

test('every picture has its own caption, which says whose the orange bar is while the colours are about doors', async () => {
  for (const reader of [null, 'TUR']) {
    const { container } = await renderOpening('TUR', reader);
    const height = box(document.querySelector('header .captions')!).height;
    for (const [name, says, orange] of [['Doors', /more places let it in/, /orange one is (yours|Türkiye)/], ['People', /taller, the more doors.*wider, the more people/, /orange line is (yours|Türkiye)/], ['Groups', /In a group, most doors are two-way.*where most members are.*Grey/, /./]] as const) {
      await choose(name);
      await expect.poll(caption).toEqual([expect.stringMatching(says)]);
      expect(caption()[0]).toMatch(orange);
      expect(/your/.test(caption()[0]!), name).toBe(reader !== null && ['Doors', 'People'].includes(name));
      // A caption with more lines than another would take height from the bars, and one door would shrink.
      expect(box(document.querySelector('header .captions')!).height, name).toBe(height);
    }
    container.remove();
  }
});

test('the captions are read out when the reader chooses, and stay quiet while the pictures play', async () => {
  await renderOpening();
  const captions = document.querySelector('header .captions')!;
  await expect.poll(() => captions.getAttribute('aria-live')).toBe('off');
  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  await expect.poll(() => captions.getAttribute('aria-live')).toBe('polite');
});

test('the tag travels together with its bar', async () => {
  await renderOpening('ARE');
  await choose('Groups');
  await expect.poll(() => moves().length).toBeGreaterThan(100);
  const line = () => box(document.querySelector('header .reader')!);
  const [start, seen] = [line().x, [] as number[]];
  while (moves().length > 0) {
    const { left, right, bottom } = box(tag());
    seen.push(line().x);
    expect(left - 2).toBeLessThanOrEqual(line().x);
    expect(line().x).toBeLessThanOrEqual(right + 2);
    expect(Math.abs(line().top - bottom - 7)).toBeLessThan(4);
    await new Promise(requestAnimationFrame);
  }
  expect(new Set(seen).size).toBeGreaterThan(10);
  expect(line().x).not.toBeCloseTo(start, 0);
});

test('pressing the picture that is on the screen keeps it there', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    await renderOpening();
    const doors = document.querySelector<HTMLInputElement>('header input[value=doors]')!;
    await vi.waitFor(() => expect(document.querySelector('header button[aria-label^=Pause]')).not.toBeNull());
    doors.click();
    await vi.advanceTimersByTimeAsync(FIRST_HOLD + HOLD);
    expect(doors.checked).toBe(true);
    expect(document.querySelector('header button[aria-label^=Play]')).not.toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

test('bars are as wide as the populations, down to the smallest, and the orange line shows on every one', async () => {
  await renderOpening('VAT');
  await choose('People');
  await expect.poll(() => moves().length).toBeGreaterThan(100);
  await expect.poll(() => moves().length, { timeout: 4000 }).toBe(0);
  const everybody = data.countries.reduce((sum, { population }) => sum + population, 0);
  for (const { iso3, population } of data.countries) {
    const drawn = new DOMMatrix(getComputedStyle(bar(iso3)).transform).a * 20 / 1000;
    expect(drawn / (population / everybody), iso3).toBeCloseTo(1, 2);
  }
  const { x, y, width, height } = box(document.querySelector('header .reader')!);
  expect(height).toBeGreaterThan(20);
  expect(document.elementFromPoint(x + width / 2, y + height - 3)).toBe(document.querySelector('header .reader'));
});

test('the whole orange line answers with the reader’s country, although it is wider than a bar', async () => {
  await page.viewport(390, 844);
  await renderOpening();
  const { x, y, height } = box(document.querySelector('header .reader')!);
  const at = async (aside: number) => {
    document.querySelector('header .bars')!.dispatchEvent(new PointerEvent('pointermove', { clientX: x + aside, clientY: y + height - 5, pointerType: 'mouse', bubbles: true }));
    await tick();
    return slider().element().getAttribute('aria-valuetext');
  };
  for (const aside of [-2, -1, 0, 1, 2]) expect(await at(aside), `${aside}`).toMatch(/^Türkiye, /);
  for (const aside of [-5, 5]) expect(await at(aside), `${aside}`).not.toMatch(/^Türkiye, /);
});

test('a picture that changes under a resting pointer is in place at once, and so is the name', async () => {
  await renderOpening();
  point('CHN');
  await expect.poll(() => pointedTag()?.textContent).toMatch(/China/);
  (document.querySelector('header input[value=people]') as HTMLInputElement).click();
  await expect.poll(() => pointedTag()?.textContent).toMatch(/China\s+opens \d+ doors, 1/);
  expect(moves()).toEqual([]);
  expect(isOver(pointedTag()!, 'CHN')).toBe(true);
  await userEvent.keyboard('{Escape}');
  await expect.poll(pointedTag).toBeNull();
});

test('pointing at the bars finishes a move at once, so the name is always that of the bar under the pointer', async () => {
  await renderOpening();
  await choose('People');
  await expect.poll(() => moves().length).toBeGreaterThan(100);
  point('TUR');
  await expect.poll(() => moves().length, { timeout: 200 }).toBe(0);
  point('CHN');
  await expect.poll(() => pointedTag()?.textContent).toMatch(/China\s+opens \d+ doors, 1\.\d+ billion people/);
  expect(isOver(pointedTag()!, 'CHN')).toBe(true);
  expect(getComputedStyle(bar('CHN')).fill).toBe('rgb(22, 39, 28)');
  point('CHN', 'pointerleave');
  await expect.poll(pointedTag).toBeNull();
  expect(getComputedStyle(bar('CHN')).fill).not.toBe('rgb(22, 39, 28)');
});

test('a bar that is touched in the middle of a move is the one that comes to rest there', async () => {
  await page.viewport(390, 844);
  await renderOpening();
  const { x, bottom } = box(document.querySelector('header .reader')!);
  const start = { clientX: x + box(document.querySelector('header .reader')!).width / 2, clientY: bottom - 5, bubbles: true };
  await choose('People');
  await expect.poll(() => moves().length).toBeGreaterThan(100);
  document.querySelector('header .bars')!.dispatchEvent(new PointerEvent('pointermove', start));
  await expect.poll(() => moves().length).toBe(0);
  const name = pointedTag()?.querySelector('strong')?.textContent;
  const under = data.countries.filter((_, i) => {
    const { left, right } = box(document.querySelectorAll('header svg rect')[i]);
    return left <= start.clientX && start.clientX <= right;
  });
  expect(under.map((country) => country.name)).toContain(name);
});

test('the reader’s tag also steps back when a smaller window brings two tags together', async () => {
  await page.viewport(1920, 900);
  await renderOpening('USA');
  // The real pointer must not come to stand on a bar when the page gets smaller.
  await page.getByRole('heading').hover();
  point('NOR');
  await expect.poll(() => pointedTag()?.textContent).toContain('Norway');
  const isShown = () => getComputedStyle(tag()).visibility === 'visible';
  expect(isShown()).toBe(true);
  await page.viewport(390, 844);
  await expect.poll(isShown).toBe(false);
  await page.viewport(1920, 900);
  await expect.poll(isShown).toBe(true);
});

test('two tags never cover each other: the reader’s steps back while its room is taken', async () => {
  await renderOpening();
  const isShown = () => getComputedStyle(tag()).visibility === 'visible';
  const sight = { both: 0, one: 0 };
  for (const name of ['Doors', 'People', 'Groups']) {
    await choose(name);
    point('TUR');
    await expect.poll(() => moves().length).toBe(0);
    for (const iso3 of ['AFG', 'KEN', 'VEN', 'RUS', 'PAN', 'CHN', 'SGP']) {
      point(iso3);
      await expect.poll(() => pointedTag()?.textContent).toContain(data.country(iso3).name);
      await tick();
      const [own, other] = [box(tag()), box(pointedTag()!)];
      const isCrowded = own.left < other.right && other.left < own.right && own.top < other.bottom && other.top < own.bottom;
      expect(isShown(), `${iso3}, ${name}`).toBe(!isCrowded);
      sight[isCrowded ? 'one' : 'both'] += 1;
    }
    point('SGP', 'pointerleave');
    await expect.poll(isShown).toBe(true);
  }
  expect(sight.both).toBeGreaterThan(5);
  expect(sight.one).toBeGreaterThan(2);
});

test('another passport takes the orange and the tag at once, also in the middle of a move', async () => {
  const { follow } = await renderOpening();
  await choose('People');
  await expect.poll(() => moves().length).toBeGreaterThan(100);
  await follow('KEN');
  expect(moves()).toEqual([]);
  expect(tag().textContent).toMatch(/Kenya\s+opens \d+ doors, [\d.]+ million people/);
  expect(isOver(tag(), 'KEN')).toBe(true);
});

test('the tag stays on its bar when the window changes size', async () => {
  const { container } = await renderOpening('KEN');
  await choose('People');
  await expect.poll(() => moves().length).toBeGreaterThan(100);
  await expect.poll(() => moves().length, { timeout: 4000 }).toBe(0);
  container.style.width = '700px';
  expect(isOver(tag(), 'KEN')).toBe(true);
  expect(moves()).toEqual([]);
});

test('bars are for reading: neither a click nor a key changes the passport', async () => {
  const { onpick } = await renderOpening();
  await slider().click({ position: { x: 300, y: 5 } });
  await userEvent.keyboard('{ArrowRight}{Enter} ');
  expect(onpick).not.toHaveBeenCalled();
});

test('the keyboard reads every bar: neighbours, both ends, first letters, and Escape puts the tag away', async () => {
  await renderOpening();
  await expect.element(slider()).toHaveAttribute('aria-valuetext', expect.stringMatching(/^Türkiye, opens \d+ doors$/));
  (slider().element() as HTMLElement).focus();
  await userEvent.keyboard('{Home}');
  await expect.element(slider()).toHaveAttribute('aria-valuetext', expect.stringMatching(/^Afghanistan, /));
  await expect.element(slider()).toHaveAttribute('aria-valuenow', '1');
  await userEvent.keyboard('{ArrowRight}{ArrowUp}');
  await expect.element(slider()).toHaveAttribute('aria-valuenow', '3');
  await userEvent.keyboard('{ArrowDown}{ArrowLeft}');
  await expect.element(slider()).toHaveAttribute('aria-valuenow', '1');
  await userEvent.keyboard('{End}');
  await expect.element(slider()).toHaveAttribute('aria-valuenow', '199');
  await userEvent.keyboard('k');
  await expect.element(slider()).toHaveAttribute('aria-valuetext', expect.stringMatching(/^Kazakhstan, /));
  await userEvent.keyboard('k');
  await expect.element(slider()).toHaveAttribute('aria-valuetext', expect.stringMatching(/^Kenya, /));
  await expect.poll(() => pointedTag()?.textContent).toMatch(/Kenya/);
  await userEvent.keyboard('{Escape}');
  await expect.poll(pointedTag).toBeNull();
});

test('a tag that a finger brought up stays after the finger is lifted, until the reader touches something else', async () => {
  await renderOpening();
  point('IND', 'pointerdown', 'touch');
  point('KEN', 'pointermove', 'touch');
  point('KEN', 'pointerup', 'touch');
  point('KEN', 'pointerleave', 'touch');
  await expect.poll(() => pointedTag()?.textContent).toMatch(/Kenya/);
  document.querySelector('h1')!.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
  await expect.poll(pointedTag).toBeNull();
});

test('the pause button stops the pictures and the move that is running', async () => {
  await renderOpening();
  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  await page.getByRole('button', { name: 'Play the pictures' }).click();
  await expect.element(page.getByRole('radio', { name: 'People' })).toBeChecked();
  await expect.poll(() => moves().length).toBeGreaterThan(100);
  await page.getByRole('button', { name: 'Pause the pictures' }).click();
  await expect.poll(() => moves().length, { timeout: 200 }).toBe(0);
  await expect.element(page.getByRole('radio', { name: 'People' })).toBeChecked();
});
