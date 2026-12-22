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
  await expect(site.locator('header')).toContainText('Communities by visa relations');
  await expect(site.locator('header')).not.toContainText(/2014|2026/);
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
  const before = await readersBar.getAttribute('d');
  await site.getByRole('combobox', { name: 'I hold a passport from' }).fill('kenya');
  await site.keyboard.press('Enter');
  await expect(readersBar).not.toHaveAttribute('d', before!);
});

test('the caution about travel is in the notes and nowhere else', async ({ site }) => {
  await site.goto('?passport=NLD');
  await expect(site.locator('footer')).toContainText('It is not travel advice.');
  await expect(site.locator('main')).not.toContainText(/embassy|travel advice|refusals, flights/);
  await expect(site.locator('footer')).not.toContainText(/undocumented/i);
  await expect(site.locator('footer')).toContainText(/World Bank, CC BY 4\.0/);
});

test('the reader’s own country is the example in every scene that needs one', async ({ site }) => {
  await site.goto('?passport=NLD');
  for (const id of ['afghanistan-map', 'afghanistan-tiles']) {
    await scrollToStep(site, id);
    await expectScene(site, /what opens to the Netherlands and to Afghanistan/);
  }
  await expect(site.locator('#afghanistan-map h2')).toHaveText(/^Trade your passport for an Afghan one, and \d+ of your \d+ doors stay open$/);
  await scrollToStep(site, 'two-doors');
  await expectScene(site, /whether doors are open both ways with the Netherlands/);
  await expect(site.locator('#two-doors')).toContainText('The Netherlands and the United States let each other’s citizens in.');
  await expect(site.locator('#two-doors')).not.toContainText('Türkiye');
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
});

test('the scene of 2014 and the explorer’s 2014 view lead to the note about the groups of 2014', async ({ site }) => {
  const note = site.getByRole('heading', { name: 'The groups of 2014' });
  await site.goto('?passport=TUR#scattered-group');
  await site.locator('#scattered-group').getByRole('link', { name: 'How we counted' }).click();
  await expect(note).toBeInViewport();

  await site.goto('?passport=TUR&layout=by-community&colour=community&snapshot=2014#explore');
  await expectScene(site, /2014$/);
  const change = site.getByRole('button', { name: 'Change the picture' });
  if (await change.isVisible()) await change.click();
  await site.getByRole('link', { name: 'How we rebuilt the groups of 2014' }).click();
  await expect(note).toBeInViewport();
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
  const still = ['your-doors', 'between-groups', 'explore'];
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

test('a country that changed groups moves to its group of today and keeps its colour of 2014', async ({ site }) => {
  const fill = (iso3: string) => site.locator(`[data-iso3="${iso3}"] .shape`).getAttribute('fill');
  await site.goto('?passport=TUR#scattered-group');
  await expectScene(site, /^Groups of countries by which countries open their doors to each other, 2014$/);
  const before = await settledPlace(site, 'QAT');
  const colours = [await fill('QAT'), await fill('EGY')];
  expect(colours[0]).not.toBe(colours[1]);

  await scrollToStep(site, 'groups-since-2014');
  await expectScene(site, /^The groups of 2026, coloured by each country’s group in 2014$/);
  expect(await settledPlace(site, 'QAT')).not.toEqual(before);
  expect([await fill('QAT'), await fill('EGY')]).toEqual(colours);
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
  for (const id of ['your-queues', 'people-ranked', 'scattered-group']) {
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
  const link = site.getByRole('link', { name: 'Third-party licences and notices' });
  const file = await request.get(new URL((await link.getAttribute('href'))!, site.url()).href);
  expect(await file.text()).toContain('Copyright (c) 2019 Ilya Ilyankou');
});

test('a broken link still opens the story', async ({ site }) => {
  await site.goto('?passport=ZZZ&layout=spiral#nowhere');
  await expectScene(site, /^The world by how many doors/);
});

test('the version of 2014 is part of the site', async ({ site, request }) => {
  await site.goto('');
  const link = site.getByRole('link', { name: 'that version still runs' });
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
    await expect(page.locator('main noscript')).toBeVisible();
    await expect(page.locator('main noscript')).toContainText('A moving picture stands here when JavaScript runs.', { useInnerText: true });
    await expect(page.getByRole('combobox', { name: 'I hold a passport from' })).toBeDisabled();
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
});
