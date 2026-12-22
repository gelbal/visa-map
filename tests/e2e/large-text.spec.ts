// ABOUTME: End-to-end tests for readers who have set larger text in their browser: the words must not cover each other.
// ABOUTME: Starts the browser with letters one and a half times as large as usual, on two phones and in a desktop window.
import { steps } from '../../src/scene/steps.ts';
import { expect, figure, scrollToStep, settledPlace, test } from './site.ts';

test.skip(() => test.info().project.name !== 'phone', 'These tests set the size themselves, so once is enough.');
test.use({ launchOptions: { args: ['--blink-settings=defaultFontSize=24'] } });

for (const [width, height] of [[320, 568], [390, 664], [1280, 800]]) {
  test.describe(`at ${width} by ${height} pixels`, () => {
    test.use({ viewport: { width, height } });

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
