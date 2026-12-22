<!--
ABOUTME: Says whose passport is orange, above the headline of every step. Pressing it opens the picker.
ABOUTME: Without JavaScript there is nothing to pick, so it is hidden and the text names the country.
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

<button type="button" popovertarget={id} aria-label={`${following.name}, change passport`} data-needs-script>
  <span class="tile" aria-hidden="true"></span>
  {following.name}
  <svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5L6 6L10.5 1.5" /></svg>
</button>

<div {id} bind:this={panel} popover ontoggle={focusField}>
  <PassportPicker {countries} value={reader} placeholder={following.name} label="I hold a passport from" onpick={pick} />
</div>

<style>
  button {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    align-self: start;
    /* A finger needs this height, the eye does not. */
    min-height: 2.75rem;
    margin: -0.6rem 0 -0.15rem;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
  }

  button:hover {
    text-decoration: underline;
    text-underline-offset: 0.18em;
  }

  .tile {
    flex: none;
    width: 1rem;
    height: 1rem;
    background: var(--selected);
    forced-color-adjust: none;
  }

  svg {
    flex: none;
    width: 0.75rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
  }

  div {
    --field-width: 100%;

    inset: 3.5rem auto auto 1rem;
    position-anchor: auto;
    /* Under the button, unless the list of countries would then run off the bottom of the screen. */
    top: clamp(0.5rem, anchor(bottom), 100svh - 24rem);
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

  /* On a small screen the list of countries needs all the room under the field. */
  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem), (max-height: 40rem) {
    div {
      inset: 0.5rem auto auto 1rem;
    }
  }
</style>
