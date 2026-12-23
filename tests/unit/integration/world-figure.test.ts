// ABOUTME: Tests the visual in a real browser: real data and geometry, scenes in, countries drawn out.
// ABOUTME: Covers moving between layouts, interrupting a move, and reading countries and pairs by pointer, touch and keyboard.
import { beforeAll, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../../../src/styles/site.css';
import WorldFigure from '../../../src/components/WorldFigure.svelte';
import { palette } from '../../../src/colour/palette.ts';
import { loadSite, type Site } from '../../../src/data/load.ts';
import { projectWorld, type WorldMap } from '../../../src/geometry/world.ts';
import { arrange } from '../../../src/layout/arrange.ts';
import { sceneFor, type Scene } from '../../../src/scene/scene.ts';

const TILE_PATH = 'M-100 -100L100 -100L100 100L-100 100Z';
const size = { width: 1000, height: 640 };
let site: Site;
let world: WorldMap;
beforeAll(async () => {
  site = await loadSite('/');
  world = projectWorld(site.topology, site.data.countries, { width: size.width, height: size.width / 2 });
  document.body.style.margin = '0';
});

async function renderFigure(change: Partial<Scene> = {}, { reader = 'TUR', duration = 80, canPick = true } = {}) {
  const onpick = vi.fn();
  const onpickpair = vi.fn();
  const choosing = canPick ? { onpick, onpickpair } : {};
  const scene = sceneFor(reader, change);
  const { data, topology } = site;
  const { container, rerender } = await render(WorldFigure, { data, topology, scene, duration, ...size, ...choosing });
  container.style.cssText = 'width: 1000px; height: 640px';
  const show = (next: Partial<Scene>) => rerender({ scene: sceneFor(reader, next) });
  return { onpick, onpickpair, show, resize: (height: number) => rerender({ height }) };
}

const country = (iso3: string) => document.querySelector(`[data-iso3="${iso3}"]`)!;
const outline = (iso3: string) => country(iso3).querySelector('path')!;
const position = (iso3: string) => {
  const { x, y, width, height } = outline(iso3).getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
};

test('draws every country and names what it shows', async () => {
  await renderFigure();
  expect(document.querySelectorAll('[data-iso3]')).toHaveLength(site.data.countries.length);
  await expect.element(page.getByRole('listbox')).toHaveAccessibleName(/how many doors each passport opens/);
  expect(outline('SGP').getAttribute('fill')).toBe(palette.open.at(-1));
});

test('morphs from the map to tiles and back', async () => {
  const { show } = await renderFigure();
  const home = position('BRA');
  const shape = outline('BRA').getAttribute('d');
  await show({ layout: 'tiles' });
  await expect.poll(() => outline('BRA').getAttribute('d')).toBe(TILE_PATH);
  expect(position('BRA')).not.toEqual(home);
  await show({ layout: 'map' });
  await expect.poll(() => outline('BRA').getAttribute('d')).toBe(shape);
  expect(position('BRA')).toEqual(home);
});

test('can be interrupted halfway and still ends where the last scene says', async () => {
  const { show } = await renderFigure({ layout: 'tiles' });
  const tile = position('BRA');
  await show({ layout: 'map' });
  await expect.poll(() => outline('BRA').getAttribute('d')).not.toBe(TILE_PATH);
  await show({ layout: 'by-region' });
  await show({ layout: 'map' });
  await show({ layout: 'tiles' });
  await expect.poll(() => position('BRA')).toEqual(tile);
  expect(outline('BRA').getAttribute('d')).toBe(TILE_PATH);
});

test('keeps moving when the space for the figure changes on the way', async () => {
  const { show, resize } = await renderFigure({}, { duration: 400 });
  const home = position('BRA');
  await show({ layout: 'by-region' });
  await resize(600);
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
  expect(outline('BRA').getAttribute('d')).not.toBe(TILE_PATH);
  await expect.poll(() => outline('BRA').getAttribute('d')).toBe(TILE_PATH);
  expect(position('BRA')).not.toEqual(home);
});

test('writes a code on a tile once it has arrived', async () => {
  const { show } = await renderFigure({}, { duration: 200 });
  await show({ layout: 'tiles' });
  await expect.poll(() => outline('BRA').getAttribute('d')).not.toBe(TILE_PATH);
  expect(country('BRA').querySelector('text')).toBeNull();
  await expect.poll(() => country('BRA').querySelector('text')?.textContent.trim()).toBe('BRA');
});

test('labels every group with its size', async () => {
  await renderFigure({ layout: 'by-access', colour: 'access' });
  const open = site.data.queues('latest', 'TUR').find((queue) => queue.code === 'F')!;
  await expect.element(page.getByText(`Visa-free ${open.members.length}`)).toBeVisible();
  await expect.element(page.getByText(/^Visa required \d+$/)).toBeVisible();
});

test('names both the reader and the country the scene is about on the map', async () => {
  await renderFigure({ subject: 'AFG', colour: 'access' });
  await expect.element(page.getByText('Türkiye', { exact: true })).toBeVisible();
  await expect.element(page.getByText('Afghanistan', { exact: true })).toBeVisible();
  expect(outline('TUR').getAttribute('fill')).toBe(palette.selected);
  expect(outline('AFG').getAttribute('fill')).not.toBe(palette.selected);
});

test('holds back names and headings until the countries have arrived', async () => {
  const { show } = await renderFigure({}, { duration: 300 });
  await show({ layout: 'by-access', colour: 'access' });
  await expect.element(page.getByText(/^Visa-free \d+$/)).toBeInTheDocument();
  const heading = page.getByText(/^Visa-free \d+$/).element().closest('.around')!;
  expect(getComputedStyle(heading).opacity).toBe('0');
  await expect.poll(() => getComputedStyle(heading).opacity).toBe('1');
  expect(outline('BRA').getAttribute('d')).toBe(TILE_PATH);
});

test('turns tiles into bars that stand on the axis and are as high as their number of doors', async () => {
  const { show } = await renderFigure({ layout: 'tiles' });
  await show({ layout: 'by-people' });
  const height = (iso3: string) => outline(iso3).getBoundingClientRect().height;
  const doors = (iso3: string) => site.data.openDoors('latest', iso3);
  await expect.poll(() => (height('DEU') / height('IND')).toFixed(2)).toBe((doors('DEU') / doors('IND')).toFixed(2));
  expect(outline('IND').getBoundingClientRect().width).toBeGreaterThan(20 * outline('NPL').getBoundingClientRect().width);
});

test('colours the bars by who a country lets in, and says so for each of them', async () => {
  const { show } = await renderFigure({ layout: 'by-doors' }, { reader: 'TUR' });
  await show({ layout: 'by-doors', colour: 'admission', subject: 'DEU' });
  await expect.poll(() => outline('JPN').getAttribute('fill')).toBe(palette.access.F);
  expect(outline('GHA').getAttribute('fill')).toBe(palette.access.R);
  await expect.element(page.getByText('Let in by Schengen')).toBeInTheDocument();

  await show({ layout: 'by-doors', colour: 'admission', subject: 'TGO' });
  await expect.poll(() => outline('JPN').getAttribute('fill')).toBe(palette.access.R);
  expect(outline('GHA').getAttribute('fill')).toBe(palette.access.F);
  // The reader keeps their own colour whatever the country decides.
  expect(outline('TUR').getAttribute('fill')).toBe(palette.selected);
  await expect.element(page.getByText('Let in by Togo')).toBeInTheDocument();
});

test('dashes contested borders on the map only', async () => {
  const { show } = await renderFigure();
  const opacity = () => getComputedStyle(document.querySelector('.disputed')!).opacity;
  expect(opacity()).toBe('1');
  await show({ layout: 'tiles' });
  await expect.poll(opacity).toBe('0');
});

test('is one tab stop, and arrow keys walk from country to country', async () => {
  const { onpick } = await renderFigure({ layout: 'tiles' }, { reader: 'FRA' });
  await userEvent.tab();
  await expect.element(page.getByRole('listbox')).toHaveFocus();
  await expect.element(page.getByRole('tooltip')).toMatchTextContent(/France/);
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(page.getByRole('tooltip')).toMatchTextContent(/Switzerland/);
  await userEvent.keyboard('{Enter}');
  expect(onpick).toHaveBeenCalledExactlyOnceWith('CHE');
});

test('a list leaves out the country it is about, also for the keyboard', async () => {
  const { show } = await renderFigure({ layout: 'by-access', colour: 'access' }, { reader: 'AFG' });
  await expect.poll(() => getComputedStyle(country('AFG')).display).toBe('none');
  expect(country('BRA').querySelector('text')?.textContent.trim()).toBe('BRA');
  await userEvent.tab();
  const [first] = site.data.queues('latest', 'AFG')[0].members;
  await expect.element(page.getByRole('tooltip')).toMatchTextContent(new RegExp(`^${site.data.country(first).name}`));
  await userEvent.keyboard('a');
  await expect.element(page.getByRole('tooltip')).toMatchTextContent(/^A(?!fghanistan)/);
  await show({ layout: 'tiles' });
  await expect.poll(() => getComputedStyle(country('AFG')).display).not.toBe('none');
});

test('snaps to a small state when the pointer is close to its dot', async () => {
  const { onpick } = await renderFigure();
  const { x, y } = position('MUS');
  const figure = page.getByRole('listbox');
  const { left, top } = figure.element().getBoundingClientRect();
  await figure.click({ position: { x: x - left + 7, y: y - top + 5 } });
  expect(onpick).toHaveBeenCalledExactlyOnceWith('MUS');
});

test('only tells what a country is while there is nothing to choose', async () => {
  await renderFigure({ layout: 'tiles' }, { canPick: false });
  await userEvent.click(country('BRA'));
  await expect.element(page.getByRole('tooltip')).toMatchTextContent(/Brazil/);
  await expect.element(page.getByRole('tooltip')).not.toMatchTextContent(/Türkiye/);
});

const tooltip = () => page.getByRole('tooltip').element().textContent;
/** The middle of a cell, in pixels of the figure. The row marks stand beside their rows, in the same order. */
function cell(passport: string, destination: string) {
  const { left, top } = page.getByRole('listbox').element().getBoundingClientRect();
  const inRow = position(passport);
  const { matrix } = arrange(sceneFor('TUR', { layout: 'matrix', colour: 'community' }), site.data, world, size);
  const x = matrix!.left + matrix!.starts[matrix!.order.indexOf(destination)] + matrix!.cell / 2;
  return { x, y: inRow.y - top, clientX: left + x, clientY: inRow.y };
}

test('a cell of the grid can be read and picked with a pointer', async () => {
  const { onpickpair } = await renderFigure({ layout: 'matrix', colour: 'community' });
  const { x, y } = cell('DEU', 'TUR');
  await page.getByRole('listbox').click({ position: { x, y } });
  expect(onpickpair).toHaveBeenCalledExactlyOnceWith('DEU', 'TUR');
  expect(tooltip()).toContain('Germany to Türkiye: visa-free');
  expect(tooltip()).toContain('Türkiye to Germany: visa required');
});

test('a finger can move over the grid and read cell after cell', async () => {
  await renderFigure({ layout: 'matrix', colour: 'community' });
  const grid = page.getByRole('listbox').element();
  const touch = (type: string, { clientX, clientY }: { clientX: number; clientY: number }) =>
    grid.dispatchEvent(new PointerEvent(type, { clientX, clientY, pointerType: 'touch', bubbles: true }));
  touch('pointerdown', cell('DEU', 'TUR'));
  await expect.poll(tooltip).toContain('Germany to Türkiye');
  touch('pointermove', cell('JPN', 'KEN'));
  await expect.poll(tooltip).toContain('Japan to Kenya');
  touch('pointerleave', cell('JPN', 'KEN'));
  await expect.poll(tooltip).toContain('Japan to Kenya');
});

test('arrow keys walk through the grid, and every pair is announced', async () => {
  const { onpickpair } = await renderFigure({ layout: 'matrix', colour: 'community', other: 'DEU' });
  await userEvent.tab();
  const announced = () => document.querySelector('[aria-live]')!.textContent;
  await expect.poll(announced).toBe('Türkiye to Germany: visa required. Germany to Türkiye: visa-free');
  await userEvent.keyboard('{ArrowDown}');
  await expect.poll(announced).not.toContain('Türkiye to Germany');
  await userEvent.keyboard('{Enter}');
  expect(onpickpair).toHaveBeenCalledExactlyOnceWith(expect.not.stringMatching('TUR'), 'DEU');
});

test('forgets a country that a new list leaves out', async () => {
  const { show } = await renderFigure({ layout: 'by-comparison', colour: 'comparison', other: 'DEU' });
  const list = page.getByRole('listbox').element();
  const { left, top } = list.getBoundingClientRect();
  await expect.poll(() => position('JPN').x).toBeGreaterThan(left);
  const { x, y } = position('JPN');
  list.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true }));
  await expect.poll(() => list.getAttribute('aria-activedescendant')).toMatch(/-JPN$/);
  await show({ layout: 'by-comparison', colour: 'comparison', other: 'JPN' });
  await expect.poll(() => list.getAttribute('aria-activedescendant')).toBeNull();
  await expect.poll(() => country('JPN').getAttribute('display')).toBe('none');
  list.dispatchEvent(new PointerEvent('pointermove', { clientX: left + 4, clientY: top + 4, bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(list.getAttribute('aria-activedescendant')).toBeNull();
});
