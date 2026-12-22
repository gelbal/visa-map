// ABOUTME: Tests a country inside a sentence in a real browser: it reads as text and changes in place.
// ABOUTME: Covers opening, typing, picking, leaving, and where the field and its list appear.
import { beforeAll, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import '../../../src/styles/site.css';
import Sentence from '../../../src/components/Sentence.svelte';
import type { Country } from '../../../src/data/contract.ts';
import { loadSite } from '../../../src/data/load.ts';
import { READER } from '../../../src/data/slots.ts';
import SentenceWithPanel from './SentenceWithPanel.svelte';

let countries: Country[];
beforeAll(async () => {
  countries = (await loadSite('/')).data.countries;
});

async function renderSentence(iso3 = 'NLD') {
  const onpick = vi.fn();
  const { container } = await render(SentenceWithPanel, { countries, iso3, text: `A passport from ${READER} opens many doors.`, onpick });
  const { name } = countries.find((country) => country.iso3 === iso3)!;
  return { onpick, container, word: page.getByRole('button', { name: `${name}, change country` }), field: page.getByRole('combobox', { name: 'Passport from' }) };
}

test('reads as one sentence', async () => {
  const { container } = await renderSentence();
  expect(container.querySelector('p')!.innerText.replace(/\s+/g, ' ').trim()).toBe('A passport from the Netherlands opens many doors.');
});

test('turns into a field with the whole list, in the same place', async () => {
  const { word, field } = await renderSentence();
  const before = word.element().getBoundingClientRect();
  await word.click();
  await expect.element(field).toHaveFocus();
  await expect.element(field).toHaveValue('Netherlands');
  expect(page.getByRole('option').elements()).toHaveLength(countries.length);
  await expect.element(page.getByRole('option', { name: 'Netherlands' })).toHaveAttribute('aria-selected', 'true');
  const now = field.element().getBoundingClientRect();
  expect(now.left).toBeCloseTo(before.left, 0);
  expect(now.top).toBeLessThanOrEqual(before.top);
  expect(now.bottom).toBeGreaterThanOrEqual(before.bottom);
  await expect.element(page.getByRole('button', { name: /^Clear/ })).not.toBeInTheDocument();
});

test('typing replaces the name, and picking closes the field and returns to the word', async () => {
  const { word, field, onpick } = await renderSentence();
  await word.click();
  await userEvent.keyboard('ken{Enter}');
  expect(onpick).toHaveBeenCalledExactlyOnceWith('KEN');
  await expect.element(field).not.toBeInTheDocument();
  await expect.element(word).toHaveFocus();
});

test('leaves the country alone on Escape, and when the reader moves on', async () => {
  const { word, field, onpick } = await renderSentence();
  await word.click();
  await userEvent.keyboard('ken{Escape}');
  await expect.element(field).not.toBeInTheDocument();
  await word.click();
  await expect.element(field).toHaveValue('Netherlands');
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  await expect.element(field).not.toBeInTheDocument();
  expect(onpick).not.toHaveBeenCalled();
});

test('a long name stays inside a narrow column', async () => {
  const { container, word } = await renderSentence('VCT');
  container.style.width = '15rem';
  const [column, chip] = [container.getBoundingClientRect(), word.element().getBoundingClientRect()];
  expect(chip.right).toBeLessThanOrEqual(column.right + 0.5);
  expect(word.element().scrollWidth).toBeLessThanOrEqual(word.element().clientWidth);
});

test('without a panel to open, the sentence has only words', async () => {
  const { container } = await render(Sentence, { text: 'Now count both ways.', reader: countries[0], panels: { reader: 'x' } });
  expect(container.querySelector('button')).toBeNull();
});
