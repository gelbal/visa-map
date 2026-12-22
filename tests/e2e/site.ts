// ABOUTME: Shared helpers for the end-to-end tests: a page that must stay free of console noise, and scene checks.
// ABOUTME: Every test that uses this fixture fails on any console message, page error or third-party request.
import { expect, test as base, type Page } from '@playwright/test';

export const test = base.extend<{ site: Page }>({
  site: async ({ page, baseURL }, use) => {
    const noise: string[] = [];
    page.on('console', (message) => noise.push(`${message.type()}: ${message.text()}`));
    page.on('pageerror', (error) => noise.push(error.message));
    page.on('request', (request) => {
      if (!request.url().startsWith(baseURL!) && !request.url().startsWith('data:')) noise.push(request.url());
    });
    await use(page);
    expect(noise).toEqual([]);
  },
});

export const figure = (page: Page) => page.getByRole('listbox', { name: / by |against|year by year/ });

/** The figure's accessible name says which scene it shows. */
export async function expectScene(page: Page, name: RegExp) {
  await expect(figure(page)).toHaveAccessibleName(name);
}

export async function scrollToStep(page: Page, id: string) {
  await page.locator(`#${id}`).evaluate((step) => step.scrollIntoView());
}

/** The numbers in the country's transform: where it is drawn and how large. */
export async function placeOf(page: Page, iso3: string): Promise<number[]> {
  const transform = (await page.locator(`[data-iso3="${iso3}"]`).getAttribute('transform'))!;
  return transform.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number);
}

/** The width of the figure can differ by a fraction of a pixel between two visits, and every place with it. */
export function expectSamePlace(actual: number[], expected: number[]) {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((number, i) => expect(number).toBeCloseTo(expected[i], 1));
}

/** Waits until the country has stopped moving, then returns its place. */
export async function settledPlace(page: Page, iso3: string): Promise<number[]> {
  const country = page.locator(`[data-iso3="${iso3}"]`);
  let before = '';
  await expect
    .poll(async () => {
      const now = (await country.getAttribute('transform'))!;
      const isStill = now === before;
      before = now;
      return isStill;
    }, { intervals: [150] })
    .toBe(true);
  return placeOf(page, iso3);
}

export { expect };
