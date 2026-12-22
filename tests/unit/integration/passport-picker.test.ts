// ABOUTME: Tests the passport picker in a real browser with the real country list.
// ABOUTME: Covers typing, arrow keys, Enter, Escape, pointer use, clearing and the ARIA state.
import { beforeAll, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import PassportPicker from '../../../src/components/PassportPicker.svelte';
import type { Country } from '../../../src/data/contract.ts';
import { loadSite } from '../../../src/data/load.ts';

let countries: Country[];
beforeAll(async () => {
  countries = (await loadSite('/')).data.countries;
});

async function renderPicker(value: string | null = null) {
  const onpick = vi.fn();
  await render(PassportPicker, { countries, value, label: 'Your passport', onpick });
  return { onpick, input: page.getByRole('combobox', { name: 'Your passport' }) };
}

test('picks a country by another common name, with the keyboard only', async () => {
  const { input, onpick } = await renderPicker();
  await userEvent.tab();
  await expect.element(input).toHaveFocus();
  await userEvent.keyboard('ivory');
  await expect.element(input).toHaveAttribute('aria-expanded', 'true');
  await expect.element(page.getByRole('option', { name: "Côte d'Ivoire" })).toHaveAttribute('aria-selected', 'true');
  await userEvent.keyboard('{Enter}');
  expect(onpick).toHaveBeenCalledExactlyOnceWith('CIV');
  await expect.element(input).toHaveAttribute('aria-expanded', 'false');
});

test('moves through the list with the arrow keys and tells assistive technology where it is', async () => {
  const { input, onpick } = await renderPicker();
  await input.fill('guinea');
  const options = page.getByRole('option').elements();
  expect(options.length).toBeGreaterThanOrEqual(4);
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(input).toHaveAttribute('aria-activedescendant', options[1].id);
  await userEvent.keyboard('{ArrowUp}{ArrowUp}');
  await expect.element(input).toHaveAttribute('aria-activedescendant', options.at(-1)!.id);
  await userEvent.keyboard('{Enter}');
  expect(onpick).toHaveBeenCalledOnce();
});

test('picks with a click or tap', async () => {
  const { input, onpick } = await renderPicker();
  await input.click();
  expect(page.getByRole('option').elements()).toHaveLength(countries.length);
  await input.fill('turkey');
  await page.getByRole('option', { name: 'Türkiye' }).click();
  expect(onpick).toHaveBeenCalledExactlyOnceWith('TUR');
});

test('an emptied field changes nothing where there has to be a country', async () => {
  const onpick = vi.fn();
  await render(PassportPicker, { countries, value: 'TUR', label: 'Passport', canClear: false, onpick });
  const input = page.getByRole('combobox', { name: 'Passport' });
  await input.click();
  await userEvent.keyboard('{Backspace}{Enter}');
  expect(onpick).not.toHaveBeenCalled();
  await userEvent.keyboard('{Escape}');
  await expect.element(input).toHaveValue('Türkiye');
});

test('Escape closes the list and brings back the chosen country', async () => {
  const { input, onpick } = await renderPicker('TUR');
  await expect.element(input).toHaveValue('Türkiye');
  await input.fill('fra');
  await userEvent.keyboard('{Escape}');
  await expect.element(input).toHaveValue('Türkiye');
  await expect.element(input).toHaveAttribute('aria-expanded', 'false');
  expect(onpick).not.toHaveBeenCalled();
});

test('says when nothing matches and picks nothing', async () => {
  const { input, onpick } = await renderPicker();
  await input.fill('zzzz');
  await expect.element(page.getByRole('status')).toHaveTextContent('No passport matches “zzzz”');
  await userEvent.keyboard('{Enter}');
  expect(onpick).not.toHaveBeenCalled();
});

test('lets go of the chosen passport when the field is emptied', async () => {
  const { input, onpick } = await renderPicker('DEU');
  await input.fill('');
  await userEvent.keyboard('{Enter}');
  expect(onpick).toHaveBeenCalledExactlyOnceWith(null);
});

test('Enter keeps the chosen passport until the reader moves or types', async () => {
  const { input, onpick } = await renderPicker('DEU');
  await input.click();
  await expect.element(page.getByRole('option', { name: 'Germany' })).toHaveAttribute('aria-selected', 'true');
  await userEvent.keyboard('{Enter}');
  expect(onpick).toHaveBeenCalledExactlyOnceWith('DEU');
});

test('Enter on an untouched list picks nobody', async () => {
  const { input, onpick } = await renderPicker();
  await input.click();
  await userEvent.keyboard('{Enter}');
  expect(onpick).not.toHaveBeenCalledWith('AFG');
  await input.click();
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(onpick).toHaveBeenLastCalledWith('AFG');
});

test('clears the chosen passport', async () => {
  const { onpick } = await renderPicker('TUR');
  await page.getByRole('button', { name: 'Clear Your passport' }).click();
  expect(onpick).toHaveBeenCalledExactlyOnceWith(null);
});
