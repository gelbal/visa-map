<!--
ABOUTME: Searchable passport picker: type a name, another common name or an ISO code.
ABOUTME: Follows the ARIA combobox pattern, so keyboard, touch and screen readers all work.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import { on } from 'svelte/events';
  import type { Country, Iso3 } from '../data/contract.ts';
  import { searchPassports } from '../passport/search.ts';

  interface Props {
    countries: Country[];
    value: Iso3 | null;
    label: string;
    placeholder?: string;
    /** Whether the reader can go back to no country at all. */
    canClear?: boolean;
    /** What the list holds, for the message that nothing matches. */
    kind?: string;
    /** Whether the list is open: the reader is choosing. */
    isOpen?: boolean;
    onpick: (iso3: Iso3 | null) => void;
  }

  let { countries, value, label, placeholder = 'Type a country', canClear = true, kind = 'passport', isOpen = $bindable(false), onpick }: Props = $props();

  /** Room for five countries, with the space around the list. */
  const LIST_HEIGHT = 300;

  const id = $props.id();
  /** The page arrives with its text before it can respond. Typing would be lost, so the field waits. */
  const isPrerendered = typeof window === 'undefined';
  const chosenName = $derived(countries.find((country) => country.iso3 === value)?.name ?? '');

  // Typing overrides the chosen name until the list closes.
  let text = $derived(chosenName);
  /** The option that Enter picks, or -1 while there is nothing to go by. */
  let activeIndex = $state(-1);
  /** Height left for the list, in pixels. */
  let room = $state(0);
  let picker: HTMLElement;
  let input: HTMLInputElement;

  // Opening the list on a chosen country offers every country, not just that one.
  const matches = $derived(isOpen ? searchPassports(countries, text === chosenName ? '' : text) : []);
  const active = $derived(matches[activeIndex]);

  /** Opens the list with the name selected, so that typing replaces it. */
  export function start() {
    if (isOpen) return;
    input.select();
    open();
  }

  /**
   * A phone's keyboard covers the page without making it shorter. The list ends above it, and the page moves up to make room.
   * A field in a panel is at the top already, and Safari would scroll the page behind it.
   */
  function findRoom() {
    const { offsetTop, height } = visualViewport!;
    const measure = () => offsetTop + height - input.getBoundingClientRect().bottom;
    if (measure() < LIST_HEIGHT && !picker.closest('[popover]')) picker.scrollIntoView();
    room = measure();
  }

  $effect(() => {
    if (!isOpen) return;
    findRoom();
    return on(visualViewport!, 'resize', findRoom);
  });

  async function open() {
    isOpen = true;
    if (text === '') activeIndex = -1;
    else if (text === chosenName) activeIndex = matches.findIndex(({ iso3 }) => iso3 === value);
    else activeIndex = 0;
    await showActive();
  }

  async function showActive() {
    await tick();
    if (active) document.getElementById(optionId(active))!.scrollIntoView({ block: 'nearest' });
  }

  function close() {
    isOpen = false;
    text = chosenName;
  }

  function pick(iso3: Iso3 | null) {
    onpick(iso3);
    close();
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) return open();
      const next = event.key === 'ArrowDown' ? activeIndex + 1 : Math.max(activeIndex, 0) - 1;
      activeIndex = (next + matches.length) % Math.max(1, matches.length);
      showActive();
    } else if (event.key === 'Enter' && isOpen) {
      event.preventDefault();
      if (active) pick(active.iso3);
      else if (text === '' && value && canClear) pick(null);
    } else if (event.key === 'Escape') {
      close();
    }
  }

  function optionId({ iso3 }: Country): string {
    return `${id}-${iso3}`;
  }
</script>

<div class="picker" bind:this={picker}>
  <label for={id}>{label}</label>
  <div class="field">
    <input
      {id}
      type="text"
      role="combobox"
      {placeholder}
      disabled={isPrerendered}
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      aria-autocomplete="list"
      aria-expanded={matches.length > 0}
      aria-controls={`${id}-list`}
      aria-activedescendant={active ? optionId(active) : undefined}
      bind:this={input}
      bind:value={text}
      oninput={open}
      onclick={start}
      onfocus={(event) => event.currentTarget.select()}
      onblur={close}
      {onkeydown}
    />
    {#if value && canClear}
      <button type="button" aria-label={`Clear ${label}`} onclick={() => onpick(null)}>×</button>
    {:else}
      <svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5L6 6L10.5 1.5" /></svg>
    {/if}
    <!-- The list scrolls, and Chrome would give it a stop of its own for the Tab key. -->
    <ul
      id={`${id}-list`}
      role="listbox"
      tabindex="-1"
      aria-label={label}
      hidden={matches.length === 0}
      style:--room={`${room}px`}
    >
      {#each matches as country, i (country.iso3)}
        <!-- The input keeps the focus and handles the keys for every option. -->
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <li
          id={optionId(country)}
          role="option"
          aria-selected={i === activeIndex}
          onmousedown={(event) => event.preventDefault()}
          onclick={() => pick(country.iso3)}
        >
          {country.name}
          <span class="code" aria-hidden="true">{country.iso3}</span>
        </li>
      {/each}
    </ul>
  </div>
  <p role="status">{isOpen && matches.length === 0 ? `No ${kind} matches “${text}”` : ''}</p>
</div>

<style>
  /* Sizes follow the text around the picker, and the custom properties let the page around it colour the field. */
  .picker {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35em 0.4em;
    align-items: center;
    scroll-margin-top: 0.5rem;
  }

  .field {
    position: relative;
    flex: 0 1 var(--field-width, 11em);
    min-width: min(100%, 9em);
  }

  input {
    width: 100%;
    min-height: 2.75rem;
    padding: 0.12em 1.5em 0.02em 0.35em;
    border: 2px solid var(--field-border, var(--ink));
    border-radius: 0.12em;
    background: var(--field, var(--paper));
    color: var(--field-ink, inherit);
    font: inherit;
    text-overflow: ellipsis;
  }

  input:disabled {
    opacity: 1;
  }

  input::placeholder {
    color: inherit;
    opacity: 1;
  }

  button {
    position: absolute;
    inset: 0 0 0 auto;
    width: max(2.75rem, 1.4em);
    border: 0;
    background: none;
    color: var(--field-ink, inherit);
    font: inherit;
    cursor: pointer;
  }

  svg {
    position: absolute;
    top: 50%;
    right: 0.5em;
    width: 0.65em;
    translate: 0 -50%;
    fill: none;
    stroke: var(--field-ink, currentColor);
    stroke-width: 2;
    pointer-events: none;
  }

  ul {
    position: absolute;
    z-index: 3;
    left: 0;
    width: max(100%, 16rem);
    max-width: calc(100vw - 2rem);
    max-height: clamp(3.25rem, var(--room) - 0.75rem, 16rem);
    margin: 0.25rem 0 0;
    padding: 0.25rem 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 2px solid var(--ink);
    border-radius: 0.25rem;
    background: var(--paper);
    color: var(--ink);
    font-size: 1rem;
    font-weight: 400;
    line-height: 1.3;
    list-style: none;
  }

  ul[hidden] {
    display: none;
  }

  li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-height: 2.75rem;
    padding: 0 0.75rem;
    cursor: pointer;
  }

  /* A touch screen would keep the look of the last thing that was tapped. */
  @media (hover: hover) {
    li:hover {
      background: var(--hover);
    }
  }

  li[aria-selected='true'] {
    background: var(--ink);
    color: var(--paper);
  }

  .code {
    font-weight: 600;
    opacity: 0.7;
  }

  [role='status'] {
    flex-basis: 100%;
    margin: 0;
    font-size: 1rem;
    font-weight: 400;
  }

  [role='status']:empty {
    display: none;
  }
</style>
