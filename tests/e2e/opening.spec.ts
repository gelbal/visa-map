// ABOUTME: End-to-end tests of the first screen: pictures that follow each other, and a reader who can stop, choose and read them.
// ABOUTME: Covers what surrounds the bars too: small screens, touch, shared links, reduced motion and a page that is still loading.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { FIRST_HOLD, HOLD } from '../../src/scene/opening-show.svelte.ts';
import { expect, figure, test } from './site.ts';

const picture = (site: Page, name: string) => site.locator('header').getByRole('radio', { name, exact: true });
const choose = (site: Page, name: string) => site.locator('header label', { hasText: name }).click();
const slider = (site: Page) => site.getByRole('slider');
const pause = (site: Page) => site.getByRole('button', { name: 'Pause the pictures' });
const passport = (site: Page) => site.getByRole('combobox', { name: 'I hold a passport from' });
const isTouch = () => test.info().project.name === 'phone';
/** Longer than any picture stays. */
const LONG = HOLD * 3;

/** Starts with a clock that the test turns, and with the button in view, which the show waits for. */
async function open(site: Page, address = '') {
  await site.clock.install();
  await site.goto(address);
  await expect(figure(site)).toHaveCount(1);
  await pause(site).or(site.getByRole('button', { name: 'Play the pictures' })).scrollIntoViewIfNeeded();
  // The observer that sees the button answers in a frame of its own.
  await site.clock.runFor(100);
}

test('the pictures follow each other once, and the page comes to rest on the first', async ({ site }) => {
  await open(site);
  await expect(picture(site, 'Doors')).toBeChecked();
  await site.clock.runFor(FIRST_HOLD);
  for (const name of ['People', 'Groups', 'Doors']) {
    await expect(picture(site, name)).toBeChecked();
    await expect(pause(site)).toBeVisible();
    await site.clock.runFor(HOLD);
  }
  await expect(site.getByRole('button', { name: 'Play the pictures' })).toBeVisible();
  await site.clock.runFor(LONG);
  await expect(picture(site, 'Doors')).toBeChecked();
});

test('the bars travel slowly when the show moves them, with nobody touching anything', async ({ site }) => {
  await site.goto('');
  await pause(site).scrollIntoViewIfNeeded();
  await expect(picture(site, 'People')).toBeChecked({ timeout: FIRST_HOLD + 4000 });
  const longest = await site.evaluate(() => Math.max(...document.getAnimations().map(({ effect }) => Number(effect!.getComputedTiming().endTime))));
  expect(longest).toBeGreaterThan(2500);
  expect(longest).toBeLessThan(3000);
});

test('the pictures wait while a bar is read, while a passport is chosen, and while nobody can see them', async ({ site }) => {
  await open(site);
  const stays = async (name: string) => {
    await site.clock.runFor(LONG);
    await expect(picture(site, name)).toBeChecked();
  };
  const goesOnTo = async (name: string) => {
    await site.clock.runFor(100);
    await site.clock.runFor(HOLD);
    await expect(picture(site, name)).toBeChecked();
  };

  await slider(site).focus();
  await stays('Doors');
  // The keyboard is still on the bars after the tag is put away.
  await site.keyboard.press('Home');
  await site.keyboard.press('Escape');
  await stays('Doors');
  await slider(site).blur();
  await goesOnTo('People');

  await passport(site).click();
  await stays('People');
  await site.keyboard.type('kenya');
  await site.keyboard.press('Enter');
  // The field keeps the focus, and its list can come back.
  await site.keyboard.press('ArrowDown');
  await stays('People');
  await site.keyboard.press('Escape');
  await pause(site).scrollIntoViewIfNeeded();
  await goesOnTo('Groups');

  const show = (state: string) => site.evaluate((visibility) => {
    Object.defineProperty(document, 'visibilityState', { value: visibility, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
  await show('hidden');
  await stays('Groups');
  await show('visible');

  await site.locator('#choose').evaluate((step) => step.scrollIntoView());
  await expect(pause(site)).not.toBeInViewport();
  await site.clock.runFor(100);
  await stays('Groups');
});

test('the show goes on after a bar was clicked or tapped, and waits again once the keyboard reads the bars', async ({ site }) => {
  await open(site);
  if (isTouch()) {
    await slider(site).tap();
    await site.clock.runFor(LONG);
    await expect(picture(site, 'Doors')).toBeChecked();
    await site.locator('h1').tap();
  } else {
    await slider(site).click();
    await site.locator('h1').hover();
  }
  await expect(site.locator('header .tag.pointed')).toHaveCount(0);
  await pause(site).scrollIntoViewIfNeeded();
  await site.clock.runFor(100);
  await site.clock.runFor(HOLD);
  await expect(picture(site, 'People')).toBeChecked();

  await slider(site).press('Home');
  await site.keyboard.press('Escape');
  await site.clock.runFor(LONG);
  await expect(picture(site, 'People')).toBeChecked();
});

for (const [width, height] of [[1440, 900], [1280, 720], [1280, 640], [390, 844], [390, 664]]) {
  test(`the first screen holds the bars, what they show and how to stop them, at ${width} by ${height} pixels`, async ({ site }) => {
    await site.setViewportSize({ width, height });
    await site.goto('');
    await expect(figure(site)).toHaveCount(1);
    for (const picture of ['Doors', 'People', 'Groups']) {
      await choose(site, picture);
      for (const part of [passport(site), slider(site), site.locator('header .captions'), site.locator('header .pictures')]) {
        await expect(part, picture).toBeInViewport({ ratio: 0.99 });
      }
    }
    expect((await slider(site).boundingBox())!.height).toBeGreaterThanOrEqual(90);
  });
}

test('nothing plays when the caption and the button are below the screen, or when a link leads into the story', async ({ site }) => {
  await site.setViewportSize({ width: 375, height: 420 });
  await site.clock.install();
  await site.goto('');
  await expect(figure(site)).toHaveCount(1);
  await expect(pause(site)).not.toBeInViewport();
  await site.clock.runFor(LONG);
  await expect(picture(site, 'Doors')).toBeChecked();

  await site.setViewportSize({ width: 1280, height: 800 });
  await site.goto('?passport=KEN#groups');
  await expect(figure(site)).toHaveCount(1);
  await expect(site.getByRole('button', { name: 'Play the pictures' })).toHaveCount(1);
});

test('with reduced motion nothing plays by itself, and the bars are in place at once', async ({ site }) => {
  await site.emulateMedia({ reducedMotion: 'reduce' });
  await open(site);
  await site.clock.runFor(LONG);
  await expect(picture(site, 'Doors')).toBeChecked();
  await choose(site, 'Groups');
  await expect(picture(site, 'Groups')).toBeChecked();
  expect(await site.evaluate(() => document.getAnimations().filter((animation) => animation instanceof CSSTransition && (animation.effect as KeyframeEffect).target!.closest('.bars')).length)).toBe(0);
  await expect(site.locator('header .names')).toContainText('West Africa');
});

test('reduced motion that is switched on halfway stops the show, and the play button still works', async ({ site }) => {
  await open(site);
  await site.clock.runFor(FIRST_HOLD);
  await expect(picture(site, 'People')).toBeChecked();
  await site.emulateMedia({ reducedMotion: 'reduce' });
  await expect(site.getByRole('button', { name: 'Play the pictures' })).toBeVisible();
  await site.clock.runFor(LONG);
  await expect(picture(site, 'People')).toBeChecked();
  const faded = site.locator('header .bars svg').evaluate((bars) => new Promise((resolve) => {
    const { animate } = bars;
    bars.animate = (...how) => {
      resolve(how[0]);
      return animate.apply(bars, how);
    };
  }));
  await site.getByRole('button', { name: 'Play the pictures' }).click();
  await expect(picture(site, 'Groups')).toBeChecked();
  expect(await faded).toEqual({ opacity: [0, 1] });
});

test('a shared link never shows a name on the bar of another country', async ({ site }) => {
  await site.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    const look = () => {
      const [tag, line] = [document.querySelector('header .tag.own'), document.querySelector('header .reader')];
      if (tag && line) {
        const [{ left, right }, { x, width }] = [tag.getBoundingClientRect(), line.getBoundingClientRect()];
        const isAtBar = left - 1 <= x + width / 2 && x + width / 2 <= right + 1;
        seen.push(`${tag.querySelector('strong')!.textContent}, ${isAtBar ? 'at its bar' : 'elsewhere'}, bar at ${Math.round((100 * x) / innerWidth)}%`);
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await site.goto('?passport=KEN');
  await expect(site.locator('header .tag.own')).toContainText('Kenya');
  await site.waitForTimeout(300);
  const seen = await site.evaluate(() => [...new Set((window as unknown as { seen: string[] }).seen)]);
  // The page arrives with Türkiye, then changes to Kenya in one step.
  expect(seen.length, seen.join('; ')).toBeLessThanOrEqual(2);
  for (const sight of seen) expect(sight).toContain('at its bar');
});

test('a bar that is pointed at says its country and count, and leaves the passport alone', async ({ site }) => {
  test.skip(isTouch(), 'A phone has no pointer that hovers.');
  await site.goto('?passport=NLD');
  await expect(figure(site)).toHaveCount(1);
  const { x, y, width, height } = (await slider(site).boundingBox())!;
  await site.mouse.move(x + 2, y + height - 5);
  await expect(site.locator('header .tag.pointed')).toHaveText(/^Afghanistan opens \d+ doors$/);
  await site.mouse.click(x + width / 3, y + height - 5);
  await expect(site).toHaveURL(/\?passport=NLD$/);
  await site.mouse.move(x + width / 3, 5);
  await expect(site.locator('header .tag.pointed')).toHaveCount(0);

  // Escape puts a tag away without moving the pointer, and the way up to a tag above the plot does not.
  await site.locator('h1').click();
  await site.mouse.move(x + width / 2, y + 5);
  await expect(site.locator('header .tag.pointed')).toHaveCount(1);
  await site.mouse.move(x + width / 2, y - 15);
  await expect(site.locator('header .tag.pointed')).toHaveCount(1);
  await site.keyboard.press('Escape');
  await expect(site.locator('header .tag.pointed')).toHaveCount(0);
});

test('in a high-contrast theme the bar that is read can be seen', async ({ site }) => {
  await site.emulateMedia({ forcedColors: 'active', colorScheme: 'dark', reducedMotion: 'reduce' });
  await site.goto('?passport=TUR');
  await expect(figure(site)).toHaveCount(1);
  await slider(site).focus();
  await site.keyboard.press('Home');
  await expect(site.locator('header .tag.pointed')).toHaveCount(1);
  const [bar, paper] = await site.locator('header rect.active').evaluate((active) => [getComputedStyle(active).fill, getComputedStyle(document.body).backgroundColor]);
  expect(bar).toBe('rgb(255, 255, 255)');
  expect(paper).not.toBe(bar);
});

test('a finger reads the bars sideways, and scrolls the page over them', async ({ site, context }) => {
  test.skip(!isTouch(), 'Only a phone has fingers on it.');
  await site.goto('?passport=NLD');
  await expect(figure(site)).toHaveCount(1);
  const { x, y, width, height } = (await slider(site).boundingBox())!;
  const session = await context.newCDPSession(site);
  const touch = (type: string, ...touchPoints: { x: number; y: number }[]) => session.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints });
  const middle = { x: x + width / 2, y: y + height / 2 };

  await touch('touchStart', middle);
  for (let i = 1; i <= 8; i++) await touch('touchMove', { x: middle.x - i * 15, y: middle.y });
  await touch('touchEnd');
  await expect(site.locator('header .tag.pointed')).toHaveText(/ opens \d+ doors$/);
  await site.locator('h1').tap();
  await expect(site.locator('header .tag.pointed')).toHaveCount(0);

  await touch('touchStart', middle);
  for (let i = 1; i <= 8; i++) await touch('touchMove', { x: middle.x, y: middle.y - i * 20 });
  await touch('touchEnd');
  await expect.poll(() => site.evaluate(() => scrollY)).toBeGreaterThan(50);
  await expect(site.locator('header .tag.pointed')).toHaveCount(0);
});

for (const [width, height] of [[320, 568], [375, 667], [390, 844], [844, 390], [1280, 720], [1440, 900]]) {
  test(`no tag covers the question, and nothing sticks out, at ${width} by ${height} pixels`, async ({ site }) => {
    await site.setViewportSize({ width, height });
    // The bars are in place at once. How they get there makes no difference here.
    await site.emulateMedia({ reducedMotion: 'reduce' });
    // The highest bars, the longest names, and the two ends of the row.
    for (const iso3 of ['ARE', 'VCT', 'BIH', 'AFG', 'SGP']) {
      await site.goto(`?passport=${iso3}`);
      await expect(figure(site)).toHaveCount(1);
      for (const name of ['People', 'Groups', 'Doors']) {
        await choose(site, name);
        const [tag, field] = [(await site.locator('header .tag.own').boundingBox())!, (await passport(site).boundingBox())!];
        // Browsers place a tag that leans on the edge with a hundredth of a pixel to spare, on either side.
        expect(tag.y, `${iso3}, ${name}`).toBeGreaterThanOrEqual(field.y + field.height);
        expect(Math.round(tag.x), `${iso3}, ${name}`).toBeGreaterThanOrEqual(0);
        expect(Math.round(tag.x + tag.width), `${iso3}, ${name}`).toBeLessThanOrEqual(width);
        expect(await site.evaluate(() => document.documentElement.scrollWidth), `${iso3}, ${name}`).toBeLessThanOrEqual(width);
      }
    }
  });

  test(`the name of a group stands under its own bars, at ${width} by ${height} pixels`, async ({ site }) => {
    await site.setViewportSize({ width, height });
    await site.emulateMedia({ reducedMotion: 'reduce' });
    await site.goto('?passport=TUR');
    await expect(figure(site)).toHaveCount(1);
    await choose(site, 'Groups');
    await expect(site.locator('header .group')).toHaveCount(4);
    const { bars, names } = await site.locator('header').evaluate((header) => {
      const rects = (selector: string) => [...header.querySelectorAll(selector)].map((element) => {
        const text = document.createRange();
        text.selectNodeContents(element);
        const { left, right, bottom } = (element.textContent ? text : element).getBoundingClientRect();
        return { left, right, bottom, colour: getComputedStyle(element).fill };
      });
      return { bars: rects('.bars rect').sort((a, b) => a.left - b.left), names: rects('.group') };
    });
    // From left to right, every group has a colour of its own, and the reader's bar is orange.
    const colours = [...new Set(bars.map(({ colour }) => colour))].filter((colour) => bars.filter((bar) => bar.colour === colour).length > 1);
    const captions = (await site.locator('header .captions').boundingBox())!;
    names.forEach(({ left, right, bottom }, i) => {
      const own = bars.filter((bar) => bar.colour === colours[i]);
      expect(left, `${i}`).toBeGreaterThanOrEqual(own[0].left - 1);
      expect(left, `${i}`).toBeLessThan(own.at(-1)!.right);
      expect(right, `${i}`).toBeLessThanOrEqual(names[i + 1]?.left ?? width);
      expect(bottom, `${i}`).toBeLessThanOrEqual(captions.y + 1);
    });
  });
}

test('one door is as high in every picture, and the show never gets stuck on a caption with more lines', async ({ site }) => {
  await site.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [[375, 667], [375, 553], [667, 375], [640, 400], [1024, 700]]) {
    await site.setViewportSize({ width, height });
    await site.goto('?passport=TUR');
    await expect(figure(site)).toHaveCount(1);
    const seen = new Set<string>();
    for (const name of ['Doors', 'People', 'Groups']) {
      await choose(site, name);
      seen.add(await site.locator('header').evaluate((header) => ['.bars', '.explanation'].map((part) => header.querySelector(part)!.getBoundingClientRect().height).join()));
    }
    expect([...seen], `${width} by ${height}`).toHaveLength(1);
  }
});

test('every picture passes the accessibility audit', async ({ site }) => {
  await site.goto('?passport=TUR');
  await expect(figure(site)).toHaveCount(1);
  for (const name of ['People', 'Groups', 'Doors']) {
    await choose(site, name);
    await site.locator('header .bars').evaluate((bars) => Promise.all(bars.getAnimations({ subtree: true }).map(({ finished }) => finished)));
    const { violations } = await new AxeBuilder({ page: site }).include('header').analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`), name).toEqual([]);
  }
});

test('the bars and their controls wait until the page can answer', async ({ site }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await site.route('**/data/matrices.json', async (route) => {
    await held;
    await route.continue();
  });
  await site.goto('');
  await expect(site.locator('header svg rect')).toHaveCount(199);
  await expect(site.locator('header .tag.own')).toHaveText(/^Türkiye opens \d+ doors$/);
  // An inert element is out of reach for the pointer, the keyboard and screen readers.
  const waiting = site.locator('header [inert]');
  await expect(waiting).toHaveCount(2);
  await expect(waiting.getByRole('slider')).toHaveCount(1);
  await expect(waiting.getByRole('radio')).toHaveCount(3);
  await expect(waiting.getByRole('button')).toHaveCount(1);
  for (let i = 0; i < 4; i++) {
    await site.keyboard.press('Tab');
    await expect(waiting.locator(':focus')).toHaveCount(0);
  }
  release();
  await expect(waiting).toHaveCount(0);
  await choose(site, 'People');
  await expect(picture(site, 'People')).toBeChecked();
});
