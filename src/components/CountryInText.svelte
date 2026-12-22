<!--
ABOUTME: A country inside a sentence, in the colour it has in the picture. Pressing it opens the panel that changes it.
ABOUTME: The name is ordinary text, so the sentence also reads without JavaScript.
-->
<script lang="ts">
  import type { Who } from '../data/slots.ts';

  /** `panel` is the id of the CountryPanel that changes this country. */
  let { name, tone, panel }: { name: string; tone: Who; panel: string } = $props();

  /** The page arrives with its text before it can respond. A panel that opened then would stand empty, so the word waits. */
  const isPrerendered = typeof window === 'undefined';
</script>

<!-- Safari does not focus a button that is pressed, and the panel opens over the word that has the focus and returns to it. -->
<button
  type="button"
  class={tone}
  popovertarget={isPrerendered ? undefined : panel}
  disabled={isPrerendered}
  aria-label={isPrerendered ? undefined : `${name}, change country`}
  onclick={({ currentTarget }) => currentTarget.focus()}
  >{name}<svg viewBox="0 0 12 8" aria-hidden="true" data-needs-script><path d="M1.5 1.5L6 6L10.5 1.5" /></svg></button>

<style>
  button {
    position: relative;
    max-width: 100%;
    padding: 0.12em 0.35em 0.02em;
    border: 0;
    border-radius: 0.15em;
    background: var(--selected);
    color: var(--on-selected);
    font: inherit;
    font-weight: 700;
    line-height: 1.2;
    text-align: left;
    cursor: pointer;
    forced-color-adjust: none;
  }

  /* Nothing happens on a press yet. */
  button:disabled {
    cursor: auto;
  }

  button:disabled svg {
    visibility: hidden;
  }

  .other {
    background: var(--compared);
    outline: 1.5px solid var(--ink);
    outline-offset: -1.5px;
  }

  @media (hover: hover) {
    button:hover {
      text-decoration: underline;
      text-underline-offset: 0.18em;
    }
  }

  button:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }

  /* A finger needs more height than a line of text has. */
  button::after {
    content: '';
    position: absolute;
    inset: -0.6em 0;
  }

  svg {
    width: 0.62em;
    margin-left: 0.35em;
    vertical-align: 0.08em;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
  }
</style>
