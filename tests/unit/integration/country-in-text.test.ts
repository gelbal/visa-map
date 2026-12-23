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
  // The word stands somewhere else in the fallback font.
  await document.fonts.load('1rem Overpass');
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

test('keeps the comma or full stop after a country on its line, at every width', async () => {
  for (const [iso3, mark] of [['TUR', ','], ['VCT', '.']]) {
    const { container } = await render(SentenceWithPanel, { countries, iso3, text: `The orange one is ${READER}${mark} Here and in every picture that follows.`, onpick: vi.fn() });
    const [paragraph, button] = [container.querySelector('p')!, container.querySelector('button')!];
    const words = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
    let text = words.nextNode();
    while (text && !(button.compareDocumentPosition(text) === Node.DOCUMENT_POSITION_FOLLOWING && text.textContent!.trim())) text = words.nextNode();
    expect(text!.textContent!.trim().startsWith(mark), iso3).toBe(true);
    const place = document.createRange();
    place.setStart(text!, text!.textContent!.indexOf(mark));
    place.setEnd(text!, text!.textContent!.indexOf(mark) + 1);
    for (let width = 120; width <= 420; width += 3) {
      paragraph.style.width = `${width}px`;
      const [word, after] = [button.getBoundingClientRect(), place.getBoundingClientRect()];
      expect(after.left, `${iso3} at ${width}`).toBeGreaterThanOrEqual(word.right - 1);
      expect(after.top, `${iso3} at ${width}`).toBeLessThan(word.bottom);
      expect(after.right, `${iso3} at ${width}`).toBeLessThanOrEqual(paragraph.getBoundingClientRect().right + 1);
    }
  }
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

test('Tab leaves the open field with its long list, which then closes', async () => {
  const { container, word, field } = await renderSentence();
  const next = container.appendChild(document.createElement('button'));
  await word.click();
  await expect.element(page.getByRole('option').first()).toBeInTheDocument();
  await userEvent.keyboard('{Tab}');
  await expect.element(field).not.toBeInTheDocument();
  expect(document.activeElement).toBe(next);
});

test('Shift and Tab go back to the text and close the field', async () => {
  const { container, word, field } = await renderSentence();
  const previous = container.insertBefore(document.createElement('button'), container.firstChild);
  await word.click();
  await expect.element(field).toHaveFocus();
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  await expect.element(field).not.toBeInTheDocument();
  expect([word.element(), previous]).toContain(document.activeElement);
});

test('pressing the word again closes the field', async () => {
  const { container, word, field } = await renderSentence();
  // On a small screen the field stands away from the word, so the word can be pressed again.
  container.style.paddingTop = '400px';
  await word.click();
  await expect.element(field).toHaveFocus();
  field.element().closest<HTMLElement>('[popover]')!.style.inset = '0 auto auto 0';
  await word.click();
  await expect.element(field).not.toBeInTheDocument();
  await word.click();
  await expect.element(field).toHaveFocus();
});

test('the field moves with the text when the page scrolls', async () => {
  const { container, word, field } = await renderSentence();
  container.style.height = '3000px';
  await word.click();
  await expect.element(field).toHaveFocus();
  const distance = () => field.element().getBoundingClientRect().top - word.element().getBoundingClientRect().top;
  const before = distance();
  scrollBy({ top: 120, behavior: 'instant' });
  expect(scrollY).toBe(120);
  expect(distance()).toBeCloseTo(before, 0);
  scrollTo({ top: 0, behavior: 'instant' });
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
