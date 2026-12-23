// ABOUTME: End-to-end tests of the site in a browser on a small screen: what a thumb reaches, what the eye can read, what stays in place.
// ABOUTME: Runs at the sizes that mobile browsers leave for a page, upright and sideways, with touch.
import { devices, type Page } from '@playwright/test';
import { steps } from '../../src/scene/steps.ts';
import { expect, expectScene, figure, scrollToStep, settledPlace, test } from './site.ts';

const { userAgent, deviceScaleFactor } = devices['Pixel 7'];
test.use({ userAgent, deviceScaleFactor, isMobile: true, hasTouch: true });
test.skip(() => test.info().project.name !== 'phone', 'These tests set the size themselves, so once is enough.');

const word = (site: Page, step: string, country: string) => (
  site.locator(`#${step}`).getByRole('button', { name: `${country}, change country` })
);
const top = async (site: Page, step: string, who: string) => (await site.locator(`#${step} button.${who}`).boundingBox())!.y;

for (const [width, height] of [[320, 454], [375, 553], [390, 664], [740, 360]]) {
  test.describe(`at ${width} by ${height} pixels`, () => {
    test.use({ viewport: { width, height } });

    test('another country leaves the reader where they are', async ({ site }) => {
      await site.goto('?passport=TUR#between-groups');
      for (const id of ['between-groups', 'over-time', 'one-way', 'schengen', 'ranking-flips']) {
        await scrollToStep(site, id);
        await settledPlace(site, 'NZL');
        await expect(figure(site)).toBeVisible();
        for (const [iso3, name] of [['VCT', 'Saint Vincent and the Grenadines'], ['AFG', 'Afghanistan'], ['BIH', 'Bosnia and Herzegovina'], ['TUR', 'Türkiye']]) {
          const button = site.locator(`#${id} button.reader`);
          // Below the pinned picture, where a reader would press it.
          await button.evaluate((element) => scrollBy({ top: element.getBoundingClientRect().top - innerHeight * 0.7, behavior: 'instant' }));
          const before = await top(site, id, 'reader');
          await button.tap();
          // An iPhone moves the page like this when its keyboard opens.
          await site.evaluate(() => scrollBy({ top: -150, behavior: 'instant' }));
          await site.keyboard.type(iso3);
          await site.keyboard.press('Enter');
          await expect(word(site, id, name)).toBeVisible();
          expect(Math.abs((await top(site, id, 'reader')) - before), `${id}: ${name}`).toBeLessThanOrEqual(1);
          await expect(site).toHaveURL(new RegExp(`passport=${iso3}#${id}$`));
        }
      }
    });

    test('everything a thumb presses is tall enough', async ({ site }) => {
      await site.goto('?passport=TUR');
      await expect(figure(site)).toBeVisible();
      for (const id of [undefined, 'choose', 'two-passports', 'explore']) {
        if (id) await scrollToStep(site, id);
        if (id) await settledPlace(site, 'NZL');
        const handle = site.getByRole('button', { name: 'Change the picture' });
        if (id === 'explore' && (await handle.isVisible())) await handle.tap();
        const low = await site.locator('.page :is(a, button, input[type=text], label:has(input))').evaluateAll((targets) => targets
          .filter((target) => target.checkVisibility({ visibilityProperty: true }))
          .map((target) => {
            const { position, top: reach } = getComputedStyle(target, '::after');
            const extra = position === 'absolute' ? -2 * parseFloat(reach) : 0;
            return { text: target.textContent!.trim(), height: target.getBoundingClientRect().height + extra };
          })
          .filter(({ height: size }) => size < 43.5));
        expect(low, id ?? 'the first screen').toEqual([]);
      }
    });

    test('the page is as wide as the screen in a wide system font too, before the typeface is there', async ({ site }) => {
      await site.goto('');
      await expect(figure(site)).toHaveCount(1);
      await site.addStyleTag({ content: ":root { font-family: Verdana, 'DejaVu Sans', sans-serif !important; }" });
      expect(await site.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });

    test('no text is too small to read', async ({ site }) => {
      await site.goto('?passport=TUR');
      await expect(figure(site)).toBeVisible();
      for (const { id } of steps) {
        await scrollToStep(site, id);
        await settledPlace(site, 'NZL');
        await expect(site.locator('.stage .waiting')).toHaveCount(0);
        // The codes on the tiles only repeat what pointing at a tile tells.
        const small = await site.locator('.page :is(h1, h2, p, li, button, a, text:not(.code), .legend span)').evaluateAll((texts) => texts
          .filter((text) => text.textContent!.trim() && text.checkVisibility({ visibilityProperty: true }))
          .map((text) => ({ text: text.textContent!.trim().slice(0, 40), size: parseFloat(getComputedStyle(text).fontSize) }))
          .filter(({ size }) => size < 11));
        expect(small, id).toEqual([]);
      }
    });

    test('the first screen holds the title, the question and the bars', async ({ site }) => {
      await site.goto('');
      await expect(figure(site)).toHaveCount(1);
      const field = site.getByRole('combobox', { name: 'I hold a passport from' });
      const bars = site.locator('header .skyline');
      for (const part of [site.locator('h1'), field, bars]) {
        const { y, height: size } = (await part.boundingBox())!;
        expect(y).toBeGreaterThanOrEqual(0);
        // The smallest phones show the foot of the bars after a short scroll.
        expect(y + (part === bars ? size / 2 : size)).toBeLessThanOrEqual(height);
      }
    });
  });
}

/** The height that is left when the keyboard is open. */
for (const [width, height] of [[390, 330], [320, 240], [740, 160]]) {
  test.describe(`with ${width} by ${height} pixels above the keyboard`, () => {
    test.use({ viewport: { width, height } });

    test('the field and its first country are in view, on the first screen and in the text', async ({ site }) => {
      await site.goto('');
      const question = site.getByRole('combobox', { name: 'I hold a passport from' });
      await question.tap();
      await site.keyboard.type('k');
      const inView = async (name: string) => {
        const [field, first] = [site.getByRole('combobox', { name, exact: true }), site.getByRole('option').first()];
        for (const part of [field, first]) {
          const { y, height: size } = (await part.boundingBox())!;
          expect(y, name).toBeGreaterThanOrEqual(0);
          expect(y + size, name).toBeLessThanOrEqual(height);
        }
        const list = (await site.getByRole('listbox', { name, exact: true }).boundingBox())!;
        expect(list.y + list.height, name).toBeLessThanOrEqual(height);
      };
      await expect(site.getByRole('option').first()).toBeVisible();
      await inView('I hold a passport from');
      await site.getByRole('option', { name: 'Kenya', exact: true }).tap();
      await expect(site).toHaveURL(/passport=KEN/);

      await scrollToStep(site, 'your-queues');
      await expectScene(site, /passport from Kenya/);
      await word(site, 'your-queues', 'Kenya').evaluate((button) => button.scrollIntoView({ block: 'end' }));
      const place = await site.evaluate(() => scrollY);
      await word(site, 'your-queues', 'Kenya').tap();
      await site.keyboard.type('k');
      // Safari and Chrome round half a pixel differently.
      expect(Math.abs((await site.evaluate(() => scrollY)) - place)).toBeLessThanOrEqual(1);
      await inView('A passport from');
    });
  });
}

for (const [width, height] of [[320, 568], [390, 664]]) {
  test.describe(`with the controls open at ${width} by ${height} pixels`, () => {
    test.use({ viewport: { width, height } });

    test('the legend of the picture can still be read', async ({ site }) => {
      await site.goto('?passport=TUR&with=AFG#explore');
      await expect(figure(site)).toBeVisible();
      await site.getByRole('button', { name: 'Change the picture' }).tap();
      const controls = site.getByRole('group', { name: 'Controls' });
      for (const colour of ['Entry rules', 'Number of doors', 'Who is let in', 'Two passports', 'Groups']) {
        await controls.getByRole('group', { name: 'Colour shows' }).getByRole('radio', { name: colour }).check();
        await settledPlace(site, 'NZL');
        const legend = await site.locator('.legend li').evaluateAll((entries) => Math.max(...entries.map((entry) => entry.getBoundingClientRect().bottom)));
        expect(legend, colour).toBeLessThanOrEqual((await controls.boundingBox())!.y);
      }
    });
  });
}

test.describe('in a desktop window that is enlarged four times', () => {
  test.use({ viewport: { width: 320, height: 240 }, isMobile: false, hasTouch: false });

  test('every picture can be seen in full, and the words pass over it', async ({ site }) => {
    await site.goto('?passport=TUR');
    await expect(figure(site)).toHaveCount(1);
    for (const { id } of steps) {
      await scrollToStep(site, id);
      await settledPlace(site, 'NZL');
      await expect(site).toHaveURL(new RegExp(id === 'choose' ? 'passport=TUR$' : `#${id}$`));
      expect((await site.locator('.stage .visual').boundingBox())!.height, id).toBeGreaterThan(180);
      const title = (await site.locator(`#${id} h2`).boundingBox())!;
      expect(title.y, id).toBeGreaterThan(150);
      const isCovered = await site.locator(`#${id} h2`).evaluate((heading) => {
        heading.scrollIntoView({ block: 'center' });
        const { left, top } = heading.getBoundingClientRect();
        return document.elementFromPoint(left + 4, top + 4) !== heading;
      });
      expect(isCovered, id).toBe(false);
    }
  });
});

test.describe('on a tablet held sideways', () => {
  test.use({ viewport: { width: 1180, height: 820 } });

  test('the field moves to the top, where the keyboard leaves room for its list', async ({ site }) => {
    await site.goto('?passport=TUR#your-queues');
    await expect(figure(site)).toBeVisible();
    await site.locator('#your-queues button.reader').tap();
    const { y } = (await site.getByRole('combobox', { name: 'A passport from', exact: true }).boundingBox())!;
    expect(y).toBeLessThan(20);
  });
});

test('a country does not answer before the page can', async ({ site }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await site.route('**/data/matrices.json', async (route) => {
    await held;
    await route.continue();
  });
  await site.goto('?passport=TUR');
  const country = site.locator('#choose button.reader');
  await expect(country).toBeDisabled();
  await expect(country.locator('svg')).toBeHidden();
  await country.tap({ force: true });
  await expect(site.locator(':popover-open')).toHaveCount(0);
  await expect(site.locator('.stage')).toContainText('The picture is loading. Until it is here, the story follows Türkiye.');
  release();
  await expect(figure(site)).toBeVisible();
  await expect(site.locator('.stage')).not.toContainText('loading');
  await country.tap();
  await expect(site.getByRole('combobox', { name: 'A passport from', exact: true })).toBeFocused();
  await expect(site.getByRole('option', { name: 'Türkiye', exact: true })).toBeInViewport();
});

test('swiping over a picture scrolls the page, and a tap shows a country', async ({ site, context }) => {
  await site.goto('?passport=TUR#your-queues');
  await settledPlace(site, 'NZL');
  const { x, y } = (await figure(site).boundingBox())!;
  const screen = await context.newCDPSession(site);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: { x: number; y: number }[]) =>
    screen.send('Input.dispatchTouchEvent', { type, touchPoints });
  const before = await site.evaluate(() => scrollY);
  await touch('touchStart', [{ x: x + 100, y: y + 200 }]);
  for (let up = 15; up <= 150; up += 15) await touch('touchMove', [{ x: x + 100, y: y + 200 - up }]);
  await touch('touchEnd', []);
  // The browser scrolls first and tells the page a moment later.
  await expect.poll(() => site.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
  await expect(site.getByRole('tooltip')).toHaveCount(0);
  await site.locator('[data-iso3="BRA"]').tap();
  await expect(site.getByRole('tooltip')).toContainText('Brazil');
  await site.locator('#your-queues h2').tap();
  await expect(site.getByRole('tooltip')).toHaveCount(0);
});

test('the page keeps clear of the notch and the bar at the bottom', async ({ site, context }) => {
  await site.setViewportSize({ width: 844, height: 390 });
  const screen = await context.newCDPSession(site);
  await screen.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 59, right: 59, bottom: 21 } });
  await site.goto('?passport=TUR#explore');
  await settledPlace(site, 'NZL');
  const boxOf = async (selector: string) => (await site.locator(selector).first().boundingBox())!;
  for (const selector of ['header .line', '#explore h2', 'footer h2']) expect((await boxOf(selector)).x, selector).toBeGreaterThanOrEqual(58);
  const picture = await boxOf('.stage svg');
  expect(picture.x + picture.width).toBeLessThanOrEqual(844 - 59);

  await site.setViewportSize({ width: 390, height: 664 });
  await screen.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: 34 } });
  await scrollToStep(site, 'explore');
  const handle = site.getByRole('button', { name: 'Change the picture' });
  const { y, height } = (await handle.boundingBox())!;
  expect(y + height).toBeCloseTo(664, 0);
  expect(height).toBeGreaterThanOrEqual(34 + 44);
});
