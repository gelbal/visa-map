<!--
ABOUTME: A country inside a sentence, in the colour it has in the picture. Pressing it opens the panel that changes it.
ABOUTME: The name is ordinary text, so the sentence also reads without JavaScript.
-->
<script lang="ts">
  import type { Who } from '../data/slots.ts';

  /** `panel` is the id of the CountryPanel that changes this country. */
  let { name, tone, panel }: { name: string; tone: Who; panel: string } = $props();
</script>

<button type="button" class={tone} popovertarget={panel} aria-label={`${name}, change country`}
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

  .other {
    background: var(--compared);
    outline: 1.5px solid var(--ink);
    outline-offset: -1.5px;
  }

  button:hover {
    text-decoration: underline;
    text-underline-offset: 0.18em;
  }

  button:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }

  /* A finger needs more height than a line of text has. */
  button::after {
    content: '';
    position: absolute;
    inset: -0.5em 0;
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
