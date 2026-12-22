<!--
ABOUTME: The quiet reminder of whose passport is orange. Pressing it opens the picker.
ABOUTME: Stands in the corner of the stage once the first screen has scrolled away.
-->
<script lang="ts">
  import type { Country, Iso3 } from '../data/contract.ts';
  import PassportPicker from './PassportPicker.svelte';

  interface Props {
    countries: Country[];
    reader: Iso3 | null;
    following: Country;
    onpick: (iso3: Iso3 | null) => void;
  }

  let { countries, reader, following, onpick }: Props = $props();

  const id = $props.id();
  let panel: HTMLElement;

  function pick(iso3: Iso3 | null) {
    onpick(iso3);
    panel.hidePopover();
  }

  function focusField(event: ToggleEvent) {
    if (event.newState === 'open') panel.querySelector('input')!.focus();
  }
</script>

<button type="button" popovertarget={id} aria-label={`${following.name}, change passport`}>
  <span class="tile" aria-hidden="true"></span>
  {following.name}
</button>

<div {id} bind:this={panel} popover ontoggle={focusField}>
  <PassportPicker {countries} value={reader} placeholder={following.name} label="I hold a passport from" onpick={pick} />
</div>

<style>
  button {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    min-height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }

  button:hover {
    text-decoration: underline;
    text-underline-offset: 0.18em;
  }

  .tile {
    width: 1rem;
    height: 1rem;
    background: var(--selected);
    forced-color-adjust: none;
  }

  div {
    --field-width: 100%;

    inset: 3.5rem auto auto 1rem;
    position-anchor: auto;
    top: anchor(bottom);
    left: anchor(left);
    width: min(22rem, calc(100vw - 2rem));
    margin: 0;
    padding: 1rem 1rem 1.25rem;
    overflow: visible;
    border: 2px solid var(--ink);
    border-radius: 0.25rem;
    background: var(--paper);
    color: inherit;
    font-weight: 700;
  }
</style>
