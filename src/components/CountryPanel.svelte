<!--
ABOUTME: The field and list that change a country in a sentence. It opens over the word that was pressed.
ABOUTME: Stands outside the text, because a paragraph cannot hold a list. Any number of words can open the same panel.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import type { Country, Iso3 } from '../data/contract.ts';
  import type { Who } from '../data/slots.ts';
  import PassportPicker from './PassportPicker.svelte';

  interface Props {
    id: string;
    countries: Country[];
    value: Iso3 | null;
    /** Read out by a screen reader. On screen the sentence around the word says it. */
    label: string;
    placeholder?: string;
    tone: Who;
    canClear?: boolean;
    kind?: string;
    onpick: (iso3: Iso3 | null) => void;
  }

  let { id, countries, value, label, placeholder, tone, canClear = false, kind, onpick }: Props = $props();

  let panel: HTMLElement;
  let picker: PassportPicker;
  /** The word in the text that was pressed, and where it stands on the page. */
  let word: HTMLElement;
  let place = $state({ left: 0, top: 0, middle: 0, scrolled: 0, width: 0 });

  // The browser then moves the focus while it opens the panel, which is the only moment a phone brings up its keyboard.
  $effect(() => panel.querySelector('input')!.setAttribute('autofocus', ''));

  function findWord({ newState }: ToggleEvent) {
    if (newState === 'closed') return;
    word = document.activeElement as HTMLElement;
    const { left, top, height } = word.getBoundingClientRect();
    place = { left, top, middle: top + height / 2, scrolled: scrollY, width: innerWidth };
  }

  /**
   * Another country changes the height of all text above. The page moves along, so the word stays where the reader sees it.
   * Under a fixed panel it returns to where it was pressed, because an iPhone moves the page when its keyboard opens.
   * On a phone that was turned meanwhile that place is gone.
   */
  async function pick(iso3: Iso3 | null) {
    const canReturn = getComputedStyle(panel).position === 'fixed' && place.width === innerWidth;
    const { top } = canReturn ? place : word.getBoundingClientRect();
    onpick(iso3);
    panel.hidePopover();
    await tick();
    if (word.isConnected) scrollBy({ top: word.getBoundingClientRect().top - top, behavior: 'instant' });
  }

  /** The word closes the panel itself when it is pressed again. */
  function leave({ relatedTarget }: FocusEvent) {
    if (relatedTarget && relatedTarget !== word && !panel.contains(relatedTarget as Node)) panel.hidePopover();
  }

  /** Going back with the keyboard leads to the word, which the open panel may cover. */
  function goBack({ key, shiftKey, target }: KeyboardEvent) {
    if (key === 'Tab' && shiftKey && target instanceof HTMLInputElement) panel.hidePopover();
  }
</script>

<!-- The keys belong to the field inside. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  {id}
  bind:this={panel}
  popover
  class={tone}
  style:--left={`${place.left}px`}
  style:--middle={`${place.middle}px`}
  style:--scrolled={`${place.scrolled}px`}
  data-needs-script
  onbeforetoggle={findWord}
  ontoggle={({ newState }) => newState === 'open' && picker.start()}
  onfocusout={leave}
  onkeydown={goBack}
>
  <PassportPicker bind:this={picker} {countries} {value} {label} {placeholder} {canClear} {kind} onpick={pick} />
</div>

<style>
  div {
    --field: var(--selected);
    --field-ink: var(--on-selected);
    --field-border: var(--ink);
    --field-width: 100%;

    position: absolute;
    /* The field lies on the word, unless its list would then run off the bottom of the screen. */
    inset: calc(clamp(0.5rem, var(--middle) - 1.375rem, 100svh - 19.5rem) + var(--scrolled)) auto auto var(--left);
    width: min(20rem, 100vw - 2rem);
    margin: 0;
    padding: 0;
    overflow: visible;
    border: 0;
    background: var(--paper);
    /* Keeps the text underneath out of the gaps around the field and its list. */
    box-shadow: 0 0 0 6px var(--paper);
    color: inherit;
    font-size: 1.1rem;
    font-weight: 700;
  }

  .other {
    --field: var(--compared);
  }

  div :global(label) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  /* The keyboard of a phone or tablet covers the lower half, so the field moves to the top. */
  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem), (max-height: 40rem), (pointer: coarse) {
    div {
      position: fixed;
      inset: 0.5rem auto auto max(1rem, env(safe-area-inset-left));
    }
  }
</style>
