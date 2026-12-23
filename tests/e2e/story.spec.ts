// ABOUTME: End-to-end tests of the story: scrolling, sharing links, and reading it without JavaScript or data.
// ABOUTME: Runs on the production build under /visa-map/, at desktop and phone size.
import { readFileSync } from 'node:fs';
import type { Findings } from '../../src/data/contract.ts';
import { palette } from '../../src/colour/palette.ts';
import { steps } from '../../src/scene/steps.ts';
import { expect, expectSamePlace, expectScene, figure, scrollToStep, settledPlace, test } from './site.ts';

const findings = JSON.parse(readFileSync('public/data/findings.json', 'utf8')) as Findings;
const percent = (id: string) => `${Math.round(Number(findings[id].value))}%`;

test('opens with the title and the question, quietly and without third parties', async ({ site }) => {
  await site.goto('');
  await expect(site.getByRole('heading', { level: 1 })).toBeInViewport();
  await expect(site.locator('header')).toContainText('The visa rules between 199 countries, and the groups they form');
  await expect(site.locator('header')).not.toContainText(/2014|2026|ranking/);
  await expect(site.getByRole('combobox', { name: 'I hold a passport from' })).toBeInViewport();
  await expectScene(site, /^The world by how many doors each passport opens/);
  await expect(site.locator('[data-iso3]')).toHaveCount(199);
  await expect(site).toHaveURL(/\/visa-map\/$/);
  await expect(site.locator('header')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('the first screen has a bar for every passport, and an orange one that follows the reader', async ({ site }) => {
  await site.goto('');
  const readersBar = site.locator('header svg .reader');
  await expect(site.locator('header svg rect')).toHaveCount(199);
  const before = (await readersBar.boundingBox())!;
  await site.getByRole('combobox', { name: 'I hold a passport from' }).fill('kenya');
  await site.keyboard.press('Enter');
  // Kenya's passport opens fewer doors than Türkiye's, which the page starts with.
  await expect.poll(async () => (await readersBar.boundingBox())!.x).toBeLessThan(before.x);
  expect((await readersBar.boundingBox())!.height).toBeLessThan(before.height);
});

test('the picture waits below the first screen', async ({ site }) => {
  for (const size of [{ width: 1440, height: 900 }, { width: 1440, height: 1400 }, { width: 390, height: 844 }]) {
    await site.setViewportSize(size);
    await site.goto('?passport=NLD');
    await expect(figure(site)).toBeVisible();
    expect(await site.locator('main').evaluate((main) => Math.round(main.getBoundingClientRect().top - innerHeight))).toBeGreaterThanOrEqual(0);
  }
});

test('the notes say whose project this is and where the data comes from, without legal talk', async ({ site }) => {
  await site.goto('?passport=NLD');
  const notes = site.locator('footer');
  await expect(notes).toContainText('This is a Fırat Gelbal project');
  await expect(notes.getByRole('link', { name: 'Fırat Gelbal' })).toHaveAttribute('href', 'https://fgelbal.com');
  await expect(notes).toContainText(/World Bank, CC BY 4\.0/);
  await expect(notes).not.toContainText(/undocumented|Wikipedia,|Third-party|travel advice/i);
  await expect(site.locator('main')).not.toContainText(/embassy|travel advice|refusals, flights|2014|the middle (passport|person)/);
});

test('every page has the reader’s country in one of its sentences, once, and nowhere else', async ({ site }) => {
  await site.goto('?passport=AFG');
  for (const { id } of steps) {
    const section = site.locator(`#${id}`);
    const country = section.getByRole('button', { name: 'Afghanistan, change country' });
    await expect(country, id).toHaveCount(1);
    await expect(section.locator('p').filter({ has: site.getByRole('button', { name: 'Afghanistan, change country' }) }), id).toHaveCount(1);
    await expect(country, id).toHaveCSS('background-color', 'rgb(255, 132, 18)');
    // Nothing stands above the headline, and no field stands beside the text.
    expect(await section.evaluate((element) => element.firstElementChild!.tagName), id).toBe('H2');
    await expect(section.getByRole('combobox'), id).toHaveCount(0);
  }
  await expect(site.locator('.stage').getByRole('button')).toHaveCount(0);
  await scrollToStep(site, 'your-queues');
  await expectScene(site, /passport from Afghanistan/);
  await settledPlace(site, 'BRA');
  await expect(site.locator('[data-iso3="AFG"]')).toBeHidden();
  await expect(figure(site).getByText('Afghanistan', { exact: true })).toHaveCount(0);
});

test('the reader’s own country is the example in every scene that needs one', async ({ site }) => {
  await site.goto('?passport=NLD');
  await scrollToStep(site, 'two-passports');
  await expectScene(site, /what opens to the Netherlands and to Afghanistan/);
  await expect(site.locator('#two-passports h2')).toHaveText(/^Trade your passport, and \d+ doors close$/);
  await expect(site.locator('#two-passports')).toContainText(/A passport from the Netherlands opens \d+ doors\. In comparison, a passport from Afghanistan opens \d+/);
  await scrollToStep(site, 'two-doors');
  await expectScene(site, /whether doors are open both ways with the Netherlands/);
  await expect(site.locator('#two-doors')).toContainText('The Netherlands and the United States let each other’s citizens in.');
  await expect(site.locator('#two-doors')).not.toContainText('Türkiye');
});

test('the reader can compare with any other country in the sentence, and the choice stays in the address', async ({ site }) => {
  await site.goto('?passport=NLD#two-passports');
  await expectScene(site, /what opens to the Netherlands and to Afghanistan/);
  await site.locator('#two-passports').getByRole('button', { name: 'Afghanistan, change country' }).click();
  const field = site.getByRole('combobox', { name: 'In comparison, a passport from' });
  await expect(field).toBeFocused();
  await field.fill('netherl');
  await expect(site.getByText('No other passport matches').filter({ visible: true })).toHaveCount(1);
  await expect(field).toHaveAttribute('aria-expanded', 'false');
  await field.fill('japan');
  await site.keyboard.press('Enter');
  await expectScene(site, /what opens to the Netherlands and to Japan/);
  await expect(site.locator('#two-passports p').first()).toContainText('In comparison, a passport from Japan');
  await expect(site).toHaveURL(/\?passport=NLD&compare=JPN#two-passports$/);

  await scrollToStep(site, 'over-time');
  await site.reload();
  await scrollToStep(site, 'two-passports');
  await expectScene(site, /what opens to the Netherlands and to Japan/);
});

test('an open list of countries never makes the page wider than the screen', async ({ site }) => {
  for (const [width, height] of [[390, 844], [360, 640], [568, 320]]) {
    await site.setViewportSize({ width, height });
    await site.goto('about:blank');
    await site.goto('?passport=VCT#two-passports');
    await expect(figure(site)).toBeVisible();
    await site.locator('#two-passports').getByRole('button', { name: 'Afghanistan, change country' }).click();
    await expect(site.getByRole('option', { name: 'Albania', exact: true })).toBeVisible();
    expect(await site.evaluate(() => document.documentElement.scrollWidth), `${width} by ${height}`).toBe(width);
  }
});

test('pointing at a line over the years names it at its end', async ({ site }) => {
  await site.goto('?passport=TUR#over-time');
  await expectScene(site, /year by year/);
  await settledPlace(site, 'NZL');
  const picture = figure(site);
  const names = picture.locator('text.active-name');
  await expect(names).toHaveCount(0);
  const { x, y, width, height } = (await picture.boundingBox())!;
  await site.mouse.move(x + width * 0.3, y + height * 0.5);
  await expect(names.first()).toBeVisible();
  await expect(picture.locator('path.active-line')).toHaveCount(1);
  await expect(picture.locator('text.active-detail')).toHaveText(/^\s*\d+ in 2018\s*$/);
  await expect(site.getByRole('tooltip')).toHaveCount(0);
  await site.mouse.move(5, 5);
  await expect(names).toHaveCount(0);
  await picture.getByText(/^\s*Kosovo \d+/).hover();
  await expect(names.first()).toHaveText(/^\s*Kosovo/);
  await site.mouse.move(5, 5);

  await picture.focus();
  await site.keyboard.press('k');
  await expect(names.first()).toHaveText(/^\s*Kazakhstan/);
});

test('every step has its words', async ({ site }) => {
  await site.goto('');
  const written = await site.locator('main section[id]').evaluateAll((sections) => sections.map(({ id }) => id));
  expect(written).toEqual(steps.map(({ id }) => id));
});

test('small numbers of things are written as words', async ({ site }) => {
  await site.goto('?passport=TUR');
  const text = await site.locator('main h2, main section p, footer h2, footer h3, footer p').allInnerTexts();
  expect(text.filter((paragraph) => /\b[1-9] (places|groups|countries|parts|combinations)\b|only [1-9]\b/.test(paragraph))).toEqual([]);
  // A number that ends a sentence before another number reads as a decimal.
  expect(text.filter((paragraph) => /\d\.\s\d/.test(paragraph))).toEqual([]);
});

test('the same bars turn from the many doors of Schengen to the few of the passports that Togo lets in', async ({ site }) => {
  await site.goto('?passport=KEN#schengen');
  await expectScene(site, /^Bars ranked by how many doors each passport opens, coloured by which passports the Schengen countries let in/);
  await expect(site.getByText('Let in by Schengen', { exact: true })).toBeVisible();
  await expect(site.locator('#schengen')).toContainText(/A passport from Kenya opens none of the 29\. With them, and nothing else changed, it would open \d+ doors/);
  const shape = (iso3: string) => site.locator(`[data-iso3="${iso3}"] .shape`);
  await expect(shape('JPN')).toHaveAttribute('fill', palette.access.F);
  await expect(shape('GHA')).toHaveAttribute('fill', palette.access.R);
  const before = await settledPlace(site, 'GHA');

  await scrollToStep(site, 'ranking-flips');
  await expectScene(site, /coloured by which passports Togo lets in/);
  await expect(site.getByText('Let in by Togo', { exact: true })).toBeVisible();
  await expect(shape('JPN')).toHaveAttribute('fill', palette.access.R);
  await expect(shape('GHA')).toHaveAttribute('fill', palette.access.F);
  expectSamePlace(await settledPlace(site, 'GHA'), before);
});

test('scrolling sets the scene, forwards, backwards and in jumps', async ({ site }) => {
  await site.goto('?passport=TUR');
  await scrollToStep(site, 'people-ranked');
  await expectScene(site, /^Bars as wide as populations/);
  await scrollToStep(site, 'every-rule');
  await expectScene(site, /^Every passport against every destination/);
  await scrollToStep(site, 'your-queues');
  await expectScene(site, /^Countries queued by what a passport from Türkiye needs/);
  await expect(site).toHaveURL(/\?passport=TUR#your-queues$/);
  await scrollToStep(site, 'choose');
  await expectScene(site, /^The world by how many doors/);
});

test('every pair of neighbouring scenes is a journey, not a jump', async ({ site }) => {
  await site.goto('?passport=TUR');
  await expect(figure(site)).toBeVisible();
  const still = ['your-doors', 'ranking-flips', 'between-groups', 'explore'];
  for (const { id } of steps.slice(1)) {
    await settledPlace(site, 'BRA');
    const placesOnTheWay = await site.locator('[data-iso3="BRA"]').evaluate(async (country, next) => {
      const places = new Set<string | null>();
      document.getElementById(next)!.scrollIntoView();
      const start = performance.now();
      while (performance.now() - start < 800) {
        places.add(country.getAttribute('transform'));
        await new Promise(requestAnimationFrame);
      }
      return places.size;
    }, id);
    if (!still.includes(id)) expect(placesOnTheWay, id).toBeGreaterThan(5);
  }
});

test('a rushed reader ends up in the same picture as a patient one', async ({ site }) => {
  await site.goto('?passport=TUR#passports-ranked');
  await expectScene(site, /^Bars ranked/);
  const patient = await settledPlace(site, 'BRA');

  await site.goto('?passport=TUR');
  await expectScene(site, /^The world by/);
  for (const id of ['groups', 'choose', 'every-rule', 'over-time', 'passports-ranked']) {
    await scrollToStep(site, id);
    await site.waitForTimeout(90);
  }
  await expectScene(site, /^Bars ranked/);
  expectSamePlace(await settledPlace(site, 'BRA'), patient);
});

test('a shared link opens the exact view the reader built', async ({ site }) => {
  await site.goto('?passport=AFG&layout=map&colour=access&snapshot=2018&focus=caribbean#explore');
  await expectScene(site, /^The world by what a passport from Afghanistan needs to enter, 2018$/);
  await expect(site).toHaveURL(/passport=AFG&layout=map&colour=access&snapshot=2018&focus=caribbean#explore$/);
});

test('a shared link lands on the headline, also when the passport makes the text above longer', async ({ site }) => {
  for (const id of ['your-queues', 'people-ranked', 'over-time']) {
    await site.goto('about:blank');
    await site.goto(`?passport=USA#${id}`);
    await expect(figure(site)).toBeVisible();
    const distance = () => site.locator(`#${id}`).evaluate((section) => {
      const margin = Number.parseFloat(getComputedStyle(section).scrollMarginTop);
      return Math.abs(section.getBoundingClientRect().top - margin);
    });
    await expect.poll(distance, id).toBeLessThan(3);
  }
});

test('a shared link keeps the reader apart from the country it is about', async ({ site }) => {
  await site.goto('?passport=TUR&country=KEN&layout=by-relation&colour=relation#explore');
  await expectScene(site, /^Countries sorted by whether doors are open both ways with Kenya/);
  await expect(site.locator('[data-iso3="TUR"] .shape')).toHaveAttribute('fill', palette.selected);
  await expect(site.getByText(/^Open to Kenya, not to them 0$/)).toBeVisible();
});

for (const passport of ['AFG', 'DEU', 'KEN', 'PSE', 'USA']) {
  test(`the whole story works with a passport from ${passport}`, async ({ site }) => {
    await site.goto(`?passport=${passport}`);
    await expect(figure(site)).toBeVisible();
    for (const { id } of steps) {
      await scrollToStep(site, id);
      // The first step is the plain address of the page.
      await expect(site).toHaveURL(id === steps[0].id ? /passport=[A-Z]{3}$/ : new RegExp(`#${id}$`));
      await expect(site.locator(`[data-iso3="${passport}"] .shape`)).toHaveAttribute('fill', palette.selected);
      await expect(site.locator('body')).not.toContainText(/\b(commonwealth|eurasia|west-africa|undefined|NaN)\b/);
    }
  });
}

test('on a wide screen the picture waits until the words of its step are near the top', async ({ site }) => {
  await site.setViewportSize({ width: 1440, height: 900 });
  await site.goto('?passport=TUR#passports-ranked');
  await expectScene(site, /^Bars ranked/);
  const scrollTo = (share: number) => site.locator('#people-ranked').evaluate((step, part) => {
    scrollBy(0, step.getBoundingClientRect().top - innerHeight * part);
  }, share);
  await scrollTo(0.6);
  await site.waitForTimeout(200);
  await expectScene(site, /^Bars ranked/);
  await scrollTo(0.3);
  await expectScene(site, /^Bars as wide/);
});

test('the licences ship with the site', async ({ site, request }) => {
  await site.goto('');
  const file = await request.get(new URL('third-party-licences.txt', site.url()).href);
  expect(await file.text()).toContain('Copyright (c) 2019 Ilya Ilyankou');
});

test('a broken link still opens the story', async ({ site }) => {
  await site.goto('?passport=ZZZ&layout=spiral#nowhere');
  await expectScene(site, /^The world by how many doors/);
});

test('the version of 2014 is part of the site', async ({ site, request }) => {
  await site.goto('');
  const link = site.getByRole('link', { name: 'a preliminary study from 2014' });
  const page = await request.get(new URL((await link.getAttribute('href'))!, site.url()).href);
  expect(page.ok()).toBe(true);
  const html = await page.text();
  expect(html).toContain('js/script.js');
  for (const file of ['js/script.js', 'js/d3.min.js', 'data/world-topo-min.json', 'data/country_visas_refined.json']) {
    expect((await request.get(new URL(file, page.url()).href)).ok(), file).toBe(true);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the whole story reads, with its numbers', async ({ page }) => {
    await page.goto('');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Who lets whom\sin/);
    for (const { id } of steps) await expect(page.locator(`#${id}`).getByRole('heading', { level: 2 })).toBeVisible();
    await expect(page.locator('#passports-ranked')).toContainText(`${findings['top-passport'].value}`);
    for (const id of ['one-way-share-inside', 'one-way-share-inside-chance']) {
      await expect(page.locator('#groups')).toContainText(percent(id));
    }
    await expect(page.locator('#every-rule')).toContainText(`${percent('one-way-favours-more-doors')} of the time`);
    await expect(page.locator('#explore').getByRole('button')).toHaveCount(0);
    await expect(page.locator('#explore').getByRole('radio')).toHaveCount(0);
    for (const country of await page.locator('main button:visible').all()) {
      await expect(country).toBeDisabled();
      await expect(country).toHaveAccessibleName(/^(Türkiye|Afghanistan)$/);
    }
    await expect(page.locator('main noscript')).toBeVisible();
    await expect(page.locator('main noscript')).toContainText('A moving picture stands here when JavaScript runs.', { useInnerText: true });
    await expect(page.getByRole('combobox', { name: 'I hold a passport from' })).toBeDisabled();
    await expect(page.locator('header svg rect')).toHaveCount(199);
    await expect(page.locator('header .pictures')).toBeHidden();
    await expect(page.locator('header [inert]').getByRole('slider')).toHaveCount(1);
  });
});

test('the story reads when the data cannot be loaded, and the error is not hidden', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/data/matrices.json', (route) => route.fulfill({ status: 404 }));
  await page.goto('');
  await expect.poll(() => errors).toEqual([expect.stringMatching(/Could not load .*matrices\.json: 404/)]);
  await expect(page.locator('#choose')).toBeVisible();
  await expect(figure(page)).toHaveCount(0);
  await expect(page.getByRole('alert')).toContainText('The pictures could not be loaded.');
  await expect(page.locator('.stage')).not.toContainText('loading', { useInnerText: true });
  await expect(page.locator('#choose').getByRole('button')).toBeDisabled();
});
