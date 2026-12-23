// ABOUTME: End-to-end tests for readers who have set larger text in their browser: the words must not cover each other.
// ABOUTME: Starts the browser with letters one and a half times as large as usual, on two phones and in a desktop window.
import { steps } from '../../src/scene/steps.ts';
import { expect, figure, scrollToStep, settledPlace, test } from './site.ts';

test.skip(() => test.info().project.name !== 'phone', 'These tests set the size themselves, so once is enough.');
test.use({ launchOptions: { args: ['--blink-settings=defaultFontSize=24'] } });

for (const [width, height] of [[320, 568], [390, 664], [1280, 800]]) {
  test.describe(`at ${width} by ${height} pixels`, () => {
    test.use({ viewport: { width, height } });

    test('the first screen keeps its words apart in every picture', async ({ site }) => {
      await site.emulateMedia({ reducedMotion: 'reduce' });
      await site.goto('?passport=VCT');
      await expect(figure(site)).toHaveCount(1);
      for (const name of ['People', 'Groups']) {
        await site.locator('header label', { hasText: name }).click();
        expect(await site.evaluate(() => document.documentElement.scrollWidth - innerWidth), name).toBe(0);
        const names = await site.locator('header .names span').evaluateAll((spans) => spans.map((span) => {
          const text = document.createRange();
          text.selectNodeContents(span);
          const { left, right } = text.getBoundingClientRect();
          return { left, right };
        }));
        for (const [i, { left }] of names.slice(1).entries()) expect(left, name).toBeGreaterThan(names[i].right + 2);
        expect(names.at(-1)!.right, name).toBeLessThanOrEqual(width);
      }
    });

    test('the explorer shows every country and the whole legend, for years with more groups too', async ({ site }) => {
      await site.emulateMedia({ reducedMotion: 'reduce' });
      for (const snapshot of ['2019', '2024', 'latest']) {
        for (const view of ['layout=tiles&colour=community', 'layout=map&colour=community', 'layout=by-community&colour=access']) {
          await site.goto(`?passport=TUR&${view}&snapshot=${snapshot}#explore`);
          await expect(site.locator('.stage [data-iso3]')).toHaveCount(199);
          const { end, legend, picture } = await site.locator('.stage').evaluate((stage) => {
            const middles = [...stage.querySelectorAll('[data-iso3] .shape')].map((shape) => shape.getBoundingClientRect()).map(({ top, bottom }) => (top + bottom) / 2);
            const { top, bottom } = stage.querySelector('svg')!.getBoundingClientRect();
            return {
              end: stage.querySelector('.panel')!.getBoundingClientRect().bottom,
              legend: Math.max(...[...stage.querySelectorAll('.legend li')].map((entry) => entry.getBoundingClientRect().bottom)),
              picture: { isWhole: middles.every((middle) => middle > top && middle < bottom) },
            };
          });
          expect(legend, `${view} in ${snapshot}`).toBeLessThanOrEqual(end + 1);
          expect(picture.isWhole, `${view} in ${snapshot}`).toBe(true);
        }
      }
    });

    test('the legend stays under its picture and off the words of the story', async ({ site }) => {
      // Two of the longest names, which take the most lines in a legend.
      await site.goto('?passport=VCT&compare=BIH');
      await expect(figure(site)).toBeVisible();
      expect(await site.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('27px');
      for (const { id } of steps) {
        await scrollToStep(site, id);
        await expect(site).toHaveURL(new RegExp(id === 'choose' ? 'compare=BIH$' : `#${id}$`));
        await settledPlace(site, 'NZL');
        const { end, legend, lowest } = await site.locator('.stage').evaluate((stage) => {
          const bottoms = (selector: string) => [...stage.querySelectorAll(selector)].map((part) => part.getBoundingClientRect().bottom);
          const tops = [...stage.querySelectorAll('.legend li')].map((entry) => entry.getBoundingClientRect().top);
          return { end: bottoms('.panel')[0], legend: { top: Math.min(...tops), bottom: Math.max(...bottoms('.legend li')) }, lowest: Math.max(...bottoms('[data-iso3] .shape')) };
        });
        expect(legend.bottom, id).toBeLessThanOrEqual(end + 1);
        expect(lowest, id).toBeLessThanOrEqual(legend.top + 1);
      }
      expect(await site.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    });
  });
}
