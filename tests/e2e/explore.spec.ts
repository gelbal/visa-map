// ABOUTME: End-to-end tests of the reader's own choices: passport, explorer, keyboard and small screens.
// ABOUTME: Includes an automated accessibility audit of every scene.
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import type { Meta } from '../../src/data/contract.ts';
import { steps } from '../../src/scene/steps.ts';
import { expect, expectScene, figure, scrollToStep, settledPlace, test } from './site.ts';

const picker = { name: 'I hold a passport from' } as const;
const pickerInText = { name: 'A passport from', exact: true } as const;

/** On a phone the controls wait in a sheet. On a desktop they are always there. */
async function openControls(site: Page) {
  await expect(figure(site)).toBeVisible();
  const handle = site.getByRole('button', { name: 'Change the picture' });
  if (await handle.isVisible()) await handle.click();
}

test('a picked passport stays with the reader through the story', async ({ site }) => {
  await site.goto('');
  await site.getByRole('combobox', picker).fill('ivory');
  await site.keyboard.press('Enter');
  await expect(site).toHaveURL(/\?passport=CIV$/);
  await scrollToStep(site, 'your-queues');
  await expectScene(site, /passport from Côte d'Ivoire/);
  await expect(site.locator('#your-queues')).toContainText(/Côte d.Ivoire/);
});

test('the passport can be changed in the text of any page', async ({ site }) => {
  await site.goto('?passport=TUR#your-queues');
  await expectScene(site, /passport from Türkiye/);
  await site.locator('#your-queues').getByRole('button', { name: 'Türkiye, change country' }).click();
  await expect(site.getByRole('combobox', pickerInText)).toBeFocused();
  await site.keyboard.type('ken');
  const [first, page] = [(await site.getByRole('option', { name: 'Kenya', exact: true }).boundingBox())!, site.viewportSize()!];
  expect(first.y).toBeGreaterThan(0);
  expect(first.y + first.height).toBeLessThan(page.height);
  await site.keyboard.press('Enter');
  await expectScene(site, /passport from Kenya/);
  await expect(site).toHaveURL(/\?passport=KEN#your-queues$/);
  const kenya = site.locator('#your-queues').getByRole('button', { name: 'Kenya, change country' });
  await expect(kenya).toBeFocused();
  await expect(kenya).toBeInViewport();
});

test('the focus stays on the country when its name brings an article or drops it', async ({ site }) => {
  await site.goto('?passport=TUR#passports-ranked');
  await expectScene(site, /^Bars ranked/);
  const words = site.locator('#passports-ranked');
  await words.getByRole('button', { name: 'Türkiye, change country' }).click();
  for (const [text, name] of [['united states', 'United States'], ['germany', 'Germany']]) {
    await site.keyboard.type(text);
    await site.keyboard.press('Enter');
    await expect(words.getByRole('button', { name: `${name}, change country` })).toBeFocused();
    await site.keyboard.press('Enter');
    await expect(site.getByRole('combobox', pickerInText)).toBeFocused();
  }
});

test('the list of passports fits on the screen wherever the sentence stands', async ({ site }) => {
  await site.goto('?passport=TUR#your-queues');
  await expectScene(site, /passport from Türkiye/);
  const mark = site.locator('#your-queues').getByRole('button', { name: 'Türkiye, change country' });
  const { height } = site.viewportSize()!;
  await mark.evaluate((button, edge) => scrollBy({ top: button.getBoundingClientRect().bottom - edge, behavior: 'instant' }), height - 8);
  await mark.click();
  const list = site.getByRole('listbox', pickerInText);
  await expect(site.getByRole('combobox', pickerInText)).toBeFocused();
  await site.keyboard.type('a');
  await expect(list).toBeVisible();
  const { y, height: size } = (await list.boundingBox())!;
  expect(y + size).toBeLessThanOrEqual(height);
});

test('the story follows Türkiye until the reader chooses, and says which bar that is', async ({ site }) => {
  await site.goto('');
  await expect(site.locator('header')).toContainText('The orange one is Türkiye.');
  await expect(site.locator('header')).not.toContainText(/until you choose/i);
  await scrollToStep(site, 'your-queues');
  await expectScene(site, /passport from Türkiye/);
  await expect(site).toHaveURL(/visa-map\/#your-queues$/);
});

test('a country in the story can be read but not chosen', async ({ site }) => {
  await site.goto('?passport=TUR#two-passports');
  await expectScene(site, /to Türkiye and to Afghanistan/);
  await settledPlace(site, 'BRA');
  await site.locator('[data-iso3="BRA"]').click();
  await expect(site.getByRole('tooltip')).toContainText('Brazil');
  await expectScene(site, /to Türkiye and to Afghanistan/);
});

test('the way into the explorer takes the picture along, and the way back returns', async ({ site }) => {
  await site.goto('?passport=TUR#people-ranked');
  await expectScene(site, /^Bars as wide as populations/);
  await site.getByRole('link', { name: 'Explore this picture' }).click();
  await expect(site.getByRole('heading', { name: 'Explore it yourself' })).toBeInViewport();
  await expectScene(site, /^Bars as wide as populations/);
  await site.getByRole('link', { name: 'Back to the story' }).click();
  await expect(site).toHaveURL(/#people-ranked$/);
  await expect(site.locator('#people-ranked h2')).toBeInViewport();
});

test('Back and Forward move between the story and the pictures the reader built', async ({ site }) => {
  await site.goto('?passport=KEN#people-ranked');
  await expectScene(site, /^Bars as wide as populations/);
  await site.getByRole('link', { name: 'Explore this picture' }).click();
  await expect(site).toHaveURL(/#explore$/);
  await openControls(site);
  await site.getByRole('radio', { name: 'Tiles' }).check();
  await site.getByRole('radio', { name: 'One-way or two-way' }).check();
  await expectScene(site, /^One tile per country by whether doors are open both ways with Kenya/);
  const built = site.url();
  const hide = site.getByRole('button', { name: 'Hide the controls' });
  if (await hide.isVisible()) {
    await hide.click();
    await expect(site.getByRole('group', { name: 'Controls' })).toBeHidden();
  }
  await site.getByRole('link', { name: 'start it again from the top' }).click();
  await expect(site).toHaveURL(/\?passport=KEN$/);
  await expect(site.getByRole('heading', { level: 1 })).toBeInViewport();
  await expectScene(site, /^The world by/);
  await settledPlace(site, 'NZL');

  await site.goBack();
  await expect(site).toHaveURL(built);
  await expectScene(site, /^One tile per country by whether doors are open both ways with Kenya/);
  await expect(site.locator('#explore')).toBeInViewport();
  await site.goBack();
  await expect(site).toHaveURL(/\?passport=KEN#people-ranked$/);
  await expectScene(site, /^Bars as wide as populations/);
  await expect(site.locator('#people-ranked')).toBeInViewport();
  await site.goForward();
  await expect(site).toHaveURL(built);
  await expectScene(site, /^One tile per country/);

  // The way back belongs to each visit: a later one from another scene does not change it.
  await site.goBack();
  await scrollToStep(site, 'every-rule');
  await site.getByRole('link', { name: 'Explore this picture' }).click();
  await expect(site.getByRole('link', { name: 'Back to the story' })).toHaveAttribute('href', '#every-rule');
  await site.goBack();
  await expect(site).toHaveURL(/#every-rule$/);
  await expectScene(site, /^Every passport against every destination/);
  await site.goForward();
  await expect(site).toHaveURL(/#explore$/);
  await site.reload();
  await expect(site.getByRole('link', { name: 'Back to the story' })).toHaveAttribute('href', '#every-rule');
});

test('Back from the explorer returns to the line that was being read', async ({ site }) => {
  await site.goto('?passport=TUR#groups');
  await settledPlace(site, 'NZL');
  await site.evaluate(() => scrollBy({ top: 250, behavior: 'instant' }));
  const before = await site.evaluate(() => scrollY);
  await site.getByRole('link', { name: 'Explore this picture' }).click();
  await expect(site).toHaveURL(/#explore$/);
  await site.goBack();
  await expect(site).toHaveURL(/#groups$/);
  await expect.poll(() => site.evaluate(() => scrollY)).toBe(before);
});

test('two passports can be compared, and any pair is told in words', async ({ site }) => {
  await site.goto('?passport=TUR#explore');
  const words = site.locator('#explore');
  await expect(words).toContainText('Look at Türkiye together with any country.');
  await expect(figure(site)).toBeVisible();
  await words.getByRole('button', { name: 'any country' }).click();
  await expect(site.getByRole('combobox', { name: 'together with' })).toBeFocused();
  await site.keyboard.type('germany');
  await site.keyboard.press('Enter');
  await expect(words).toContainText('Look at Türkiye together with Germany.');
  await expect(words).toContainText('With a passport from Türkiye, Germany asks for a visa before travel.');
  await expect(words).toContainText(/With a passport from Germany, Türkiye asks for no visa/);
  await expect(words).toContainText(/Of the \d+ other places, \d+ open to both, .* to neither\./);
  await openControls(site);
  const controls = site.getByRole('group', { name: 'Controls' });
  await controls.getByRole('radio', { name: 'Two passports' }).check();
  await controls.getByRole('radio', { name: 'Lanes' }).check();
  await expectScene(site, /^Countries sorted by what opens to Türkiye and to Germany/);
  await expect(site).toHaveURL(/with=DEU/);
  await controls.getByRole('radio', { name: 'As a destination' }).check();
  await expectScene(site, /^Countries sorted by which passports Türkiye and Germany let in/);
  await expect(words).toContainText(/Of the \d+ other passports, \d+ are let in by both,/);
});

test('the sentence in the explorer follows the reader’s passport, a swap and an empty second place', async ({ site }) => {
  await site.goto('?passport=TUR&layout=tiles&colour=relation&with=DEU#explore');
  const words = site.locator('#explore');
  await expect(figure(site)).toBeVisible();
  await words.getByRole('button', { name: 'Swap the two' }).click();
  await expect(words).toContainText('Look at Germany together with Türkiye.');
  await expect(words.getByRole('button', { name: 'Türkiye, change country' })).toHaveCSS('background-color', 'rgb(255, 132, 18)');
  await words.getByRole('button', { name: 'Türkiye, change country' }).click();
  await site.keyboard.type('kenya');
  await site.keyboard.press('Enter');
  await expect(words).toContainText('Look at Germany together with Kenya.');
  await expect(site).toHaveURL(/passport=KEN/);
  await words.getByRole('button', { name: 'Kenya, change country' }).click();
  await site.getByRole('button', { name: 'Clear together with' }).click();
  await expect(words).toContainText('Look at Germany together with any country.');
  // The reader's own country is still orange in the picture, so a sentence names it, and it can be changed there.
  await expect(words).toContainText('The orange one is Kenya.');
  await words.getByRole('button', { name: 'Kenya, change country' }).click();
  await site.keyboard.type('germany');
  await site.keyboard.press('Enter');
  await expect(site).toHaveURL(/passport=DEU/);
  await expect(words).toContainText('Look at Germany together with any country.');
  await expect(words).not.toContainText('The orange one', { useInnerText: true });
});

test('pressing a country in the explorer pairs it, and pressing it again lets go', async ({ site }) => {
  await site.goto('?passport=TUR&layout=tiles&colour=relation#explore');
  await expectScene(site, /^One tile per country/);
  await settledPlace(site, 'BRA');
  await site.locator('[data-iso3="BRA"]').click();
  await expect(site).toHaveURL(/with=BRA/);
  await expect(site.locator('[data-iso3="BRA"] .shape')).toHaveClass(/ringed/);
  await site.locator('[data-iso3="BRA"]').click();
  await expect(site).not.toHaveURL(/with=/);
});

test('a country can be read as a passport and as a destination', async ({ site }) => {
  await site.goto('?passport=TUR&layout=by-access&colour=access#explore');
  await openControls(site);
  await site.getByRole('radio', { name: 'As a destination' }).check();
  await expectScene(site, /^Countries queued by what each passport needs to enter Türkiye/);
});

test('only the years that can answer the question are on offer', async ({ site }) => {
  const { snapshots } = JSON.parse(readFileSync('public/data/meta.json', 'utf8')) as Meta;
  const years = site.getByRole('group', { name: 'Rules of' }).getByRole('radio');
  await site.goto('?passport=TUR&layout=by-access&colour=access#explore');
  await openControls(site);
  await expect(years).toHaveCount(snapshots.length);
  await site.getByRole('radio', { name: 'Ranking' }).check();
  await expect(years).toHaveCount(snapshots.filter(({ comparable }) => comparable.opensDoor).length);
  await expect(site.getByRole('radio', { name: '2019', exact: true })).toHaveCount(0);
  await expect(site.locator('#explore input:disabled')).toHaveCount(0);
  await site.getByRole('radio', { name: 'Since 2018' }).check();
  await expect(years).toHaveCount(0);
});

test('the story can start again from the explorer and from the end, with the same passport', async ({ site }) => {
  for (const link of ['start it again from the top', 'Back to the top']) {
    await site.goto('about:blank');
    await site.goto('?passport=KEN&layout=tiles&colour=relation#explore');
    await expectScene(site, /^One tile per country/);
    await site.getByRole('link', { name: link }).click();
    await expect(site.getByRole('heading', { level: 1 })).toBeInViewport();
    await expect(site).toHaveURL(/\/visa-map\/\?passport=KEN$/);
    await expect(site.getByRole('combobox', picker).first()).toHaveValue('Kenya');
    await expectScene(site, /^The world by how many doors/);
  }
});

test('every starting point opens a picture about the reader’s passport', async ({ site }) => {
  await site.goto('?passport=KEN#explore');
  await expect(figure(site)).toBeVisible();
  for (const [label, title, address] of [
    ['The Middle East', /^The world by which countries open/, /focus=middle-east/],
    ['Small states', /^One tile per country/, /spotlight=/],
    ['In no group', /^Groups of countries/, /spotlight=/],
    ['Closed borders', /, Nov 2020$/, /snapshot=2020-11/],
  ] as const) {
    const start = site.getByRole('button', { name: label });
    await start.evaluate((button) => button.scrollIntoView());
    await start.click();
    await expectScene(site, title);
    await expect(site).toHaveURL(address);
    // The address names a country only when the picture is about another one than the reader's.
    await expect(site).not.toHaveURL(/country=/);
  }
});

test('the controls never cover the whole picture', async ({ site }) => {
  await site.goto('?passport=TUR#explore');
  await expect(figure(site)).toBeVisible();
  await openControls(site);
  await site.waitForTimeout(400);
  const picture = (await figure(site).boundingBox())!;
  const panel = (await site.getByRole('group', { name: 'Controls' }).boundingBox())!;
  const isBeside = panel.x + panel.width <= picture.x;
  const free = Math.min(panel.y, picture.y + picture.height) - picture.y;
  expect(isBeside || free > picture.height * 0.75).toBe(true);
});

test('everything works from the keyboard', async ({ site }) => {
  await site.goto('');
  await expectScene(site, /how many doors/);
  await site.keyboard.press('Tab');
  await expect(site.getByRole('combobox', picker)).toBeFocused();
  await site.keyboard.type('turkey');
  await site.keyboard.press('Enter');
  await expect(site).toHaveURL(/passport=TUR$/);
  await site.goto('?passport=TUR&layout=matrix&colour=community#explore');
  await figure(site).focus();
  await expect(site.getByRole('tooltip')).toContainText('Türkiye');
  await site.keyboard.press('ArrowRight');
  await site.keyboard.press('Enter');
  await expect(site).toHaveURL(/with=[A-Z]{3}/);
});

test('the keyboard reaches the picture and its links before the words of the story', async ({ site }) => {
  await site.goto('?passport=TUR');
  await expect(figure(site)).toBeVisible();
  await site.getByRole('combobox', picker).first().focus();
  const isReached = async (name: string) => {
    for (let presses = 0; presses < 6; presses++) {
      await site.keyboard.press('Tab');
      if (await site.getByRole('link', { name }).evaluate((link) => link === document.activeElement)) return true;
    }
    return false;
  };
  expect(await isReached('Explore this picture')).toBe(true);
  await site.keyboard.press('Tab');
  await expect(figure(site)).toBeFocused();
  await site.keyboard.press('k');
  await expect(site.getByRole('tooltip')).toContainText('Kazakhstan');
  await site.keyboard.press('k');
  await expect(site.getByRole('tooltip')).toContainText('Kenya');
});

test('turning a phone keeps the reader on their step, with the picture beside the words', async ({ site }) => {
  await site.setViewportSize({ width: 390, height: 844 });
  await site.goto('?passport=TUR#every-rule');
  await expectScene(site, /^Every passport against every destination/);
  await settledPlace(site, 'NZL');
  for (const [width, height] of [[740, 360], [568, 320]]) {
    await site.setViewportSize({ width, height });
    await expect(site.locator('#every-rule h2')).toBeInViewport();
    await expectScene(site, /^Every passport against every destination/);
    const [words, picture] = [(await site.locator('#every-rule h2').boundingBox())!, (await figure(site).boundingBox())!];
    expect(words.x + words.width).toBeLessThanOrEqual(picture.x);
    expect(picture.height).toBeGreaterThan(height - 100);
    await site.setViewportSize({ width: 390, height: 844 });
    await expect(site.locator('#every-rule h2')).toBeInViewport();
    await expectScene(site, /^Every passport against every destination/);
  }
});

test('turning a phone while the list is open brings the reader back to the word on screen', async ({ site }) => {
  await site.setViewportSize({ width: 390, height: 664 });
  await site.goto('?passport=TUR#between-groups');
  await expectScene(site, /^Groups of countries by whether doors/);
  await site.locator('#between-groups button.reader').click();
  await site.setViewportSize({ width: 740, height: 360 });
  await expect(site.locator('#between-groups h2')).toBeInViewport();
  await site.keyboard.type('kenya');
  await site.keyboard.press('Enter');
  await expect(site.locator('#between-groups button.reader')).toHaveText('Kenya');
  await expect(site.locator('#between-groups')).toBeInViewport({ ratio: 0.3 });
  await expect(site).toHaveURL(/passport=KEN#between-groups$/);
});

test('a long country name leaves the link to the explorer on one line', async ({ site }) => {
  await site.setViewportSize({ width: 568, height: 320 });
  await site.goto('?passport=VCT#over-time');
  const link = (await site.getByRole('link', { name: 'Explore this picture' }).boundingBox())!;
  expect(link.height).toBeLessThan(60);
  expect(link.x + link.width).toBeLessThanOrEqual(568);
});

test('on a phone the button for the controls leaves with the explorer', async ({ site }) => {
  await site.setViewportSize({ width: 390, height: 844 });
  await site.goto('?passport=TUR#explore');
  const handle = site.getByRole('button', { name: 'Hide the controls' });
  await site.getByRole('button', { name: 'Change the picture' }).click();
  await expect(handle).toBeVisible();
  await site.locator('footer').evaluate((notes) => notes.scrollIntoView());
  await expect(handle).toBeHidden();
  await expect(site.getByRole('group', { name: 'Controls' })).toBeHidden();
  await scrollToStep(site, 'explore');
  await expect(handle).toBeVisible();
});

test('reduced motion places countries at once', async ({ site }) => {
  await site.emulateMedia({ reducedMotion: 'reduce' });
  await site.goto('');
  await expectScene(site, /^The world by/);
  const places = await site.locator('[data-iso3="BRA"]').evaluateHandle((country) => {
    const seen: string[] = [];
    new MutationObserver(() => seen.push(country.getAttribute('transform')!)).observe(country, { attributeFilter: ['transform'] });
    return seen;
  });
  await scrollToStep(site, 'passports-ranked');
  await expectScene(site, /^Bars ranked/);
  await settledPlace(site, 'BRA');
  // One place for the scene, and one more if the picture then gets more room on a phone. A move would take dozens.
  const count = await places.evaluate((seen) => new Set(seen).size);
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThanOrEqual(2);
});

for (const [width, height] of [[360, 640], [640, 360], [568, 320]]) {
  test(`nothing sticks out on a phone of ${width} by ${height} pixels`, async ({ site }) => {
    await site.setViewportSize({ width, height });
    await site.goto('?passport=TUR');
    await expect(figure(site)).toBeVisible();
    for (const { id } of steps) {
      await scrollToStep(site, id);
      await settledPlace(site, 'NZL');
      expect(await site.evaluate(() => document.documentElement.scrollWidth), id).toBe(width);
      const below = await site.locator('.stage .legend').evaluateAll((legends) => legends.map((legend) => (
        legend.firstElementChild!.getBoundingClientRect().bottom - legend.closest('.stage')!.getBoundingClientRect().bottom
      )));
      expect(Math.max(0, ...below), `${id}: the legend`).toBeLessThanOrEqual(1);
    }
  });
}

for (const { id } of steps) {
  test(`has no accessibility violations at "${id}"`, async ({ site }) => {
    await site.goto(`?passport=TUR#${id}`);
    await expect(figure(site)).toBeVisible();
    await settledPlace(site, 'NZL');
    const { violations } = await new AxeBuilder({ page: site }).analyze();
    expect(violations.map(({ id: rule, nodes }) => `${rule}: ${nodes[0].html}`)).toEqual([]);
  });
}
