<!--
ABOUTME: The field and list that change a country in a sentence. It opens over the word that was pressed.
ABOUTME: Stands outside the text, because a paragraph cannot hold a list. Any number of words can open the same panel.
-->
<script lang="ts">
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
    onpick: (iso3: Iso3 | null) => void;
  }

  let { id, countries, value, label, placeholder, tone, canClear = false, onpick }: Props = $props();

  let panel: HTMLElement;
  let picker: PassportPicker;

  // The browser then moves the focus while it opens the panel, which is the only moment a phone brings up its keyboard.
  $effect(() => panel.querySelector('input')!.setAttribute('autofocus', ''));

  function pick(iso3: Iso3 | null) {
    onpick(iso3);
    panel.hidePopover();
  }

  function leave({ relatedTarget }: FocusEvent) {
    if (relatedTarget && !panel.contains(relatedTarget as Node)) panel.hidePopover();
  }
</script>

<div
  {id}
  bind:this={panel}
  popover
  class={tone}
  data-needs-script
  ontoggle={({ newState }) => newState === 'open' && picker.open()}
  onfocusout={leave}
>
  <PassportPicker bind:this={picker} {countries} {value} {label} {placeholder} {canClear} onpick={pick} />
</div>

<style>
  div {
    --field: var(--selected);
    --field-ink: var(--on-selected);
    --field-border: var(--ink);
    --field-width: 100%;

    inset: 3.5rem auto auto 1rem;
    position-anchor: auto;
    /* The field lies on the word, unless its list would then run off the bottom of the screen. */
    top: clamp(0.5rem, anchor(center) - 1.375rem, 100svh - 19.5rem);
    left: anchor(left);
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

  /* On a small screen the keyboard covers the lower half, so the field moves to the top. */
  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem), (max-height: 40rem) {
    div {
      inset: 0.5rem auto auto 1rem;
    }
  }
</style>
