<!--
ABOUTME: The first screen: the title, one question, and every passport as a bar with the reader's in orange.
ABOUTME: The picker is part of the sentence. The choice stays with the reader through the story.
-->
<script lang="ts">
  import type { Iso3 } from '../data/contract.ts';
  import type { Dataset } from '../data/dataset.ts';
  import PassportPicker from './PassportPicker.svelte';
  import Skyline from './Skyline.svelte';

  interface Props {
    data: Dataset;
    /** The passport the reader chose, or null while the story follows another one. */
    reader: Iso3 | null;
    passport: Iso3;
    /** The step that the first screen belongs to. */
    step: string;
    onpick: (iso3: Iso3 | null) => void;
  }

  let { data, reader, passport, step, onpick }: Props = $props();

  const following = $derived(data.country(passport).name);
</script>

<header id="top" data-step={step}>
  <h1>Who lets whom&nbsp;in</h1>
  <p class="line">Communities by visa relations</p>

  <div class="question">
    <PassportPicker countries={data.countries} value={reader} placeholder={following} label="I hold a passport from" {onpick} />
    <p class="help">
      {#if reader}
        We will follow it through the story.
      {:else}
        Until you choose, the story follows {following}, near the middle of the ranking.
      {/if}
    </p>
  </div>

  <div class="skyline">
    <Skyline {data} reader={passport} />
  </div>
  <p class="caption">Each bar is a passport. The taller the bar, the more places let it in. The orange one is {reader ? 'yours' : following}.</p>

  <a class="start" href={`#${step}`}>
    Start
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2V21M3.5 12.5L12 21L20.5 12.5" /></svg>
  </a>
</header>

<style>
  header {
    --field: var(--selected);
    --field-ink: #12241a;
    --field-border: var(--selected);

    position: relative;
    display: grid;
    grid-template-rows: auto auto 1fr auto auto;
    min-height: min(94svh, 66rem);
    padding: clamp(1.25rem, 3vw, 2.75rem) clamp(1rem, 3.5vw, 3.25rem) 0.75rem;
  }

  h1 {
    max-width: 8ch;
    margin: 0.06em 0 0 -0.04em;
    font-size: clamp(4.5rem, min(15vw, 24svh), 15rem);
    font-weight: 900;
    line-height: 0.84;
    letter-spacing: -0.035em;
    text-wrap: balance;
  }

  .line {
    margin: 1rem 0 0;
    font-size: clamp(1.1rem, 1.7vw, 1.5rem);
    line-height: 1.3;
  }

  /* Above the bars, so the list of the picker can lie on them. */
  .question {
    position: relative;
    z-index: 1;
    align-self: center;
    padding: 1.25rem 0;
    font-size: clamp(1.6rem, 3.1vw, 2.9rem);
    font-weight: 700;
    line-height: 1.15;
  }

  .help {
    margin: 0.75rem 0 0;
    font-size: 1.05rem;
    font-weight: 400;
    line-height: 1.4;
  }

  .skyline {
    height: clamp(7rem, 24svh, 17rem);
    margin: 0 calc(-1 * clamp(1rem, 3.5vw, 3.25rem));
    border-bottom: 4px solid var(--ink);
  }

  .caption {
    margin: 0.5rem 0 0;
    color: var(--quiet-ink);
    font-size: 0.85rem;
    line-height: 1.35;
  }

  .start {
    position: absolute;
    top: clamp(1.25rem, 3vw, 2.75rem);
    right: clamp(1rem, 3.5vw, 3.25rem);
    display: grid;
    justify-items: center;
    color: inherit;
    font-size: 1.1rem;
    font-weight: 700;
    text-decoration: none;
  }

  .start svg {
    width: clamp(3rem, 13vw, 13rem);
    fill: none;
    stroke: currentColor;
    stroke-width: 4;
  }

  .start:hover svg {
    translate: 0 0.35rem;
  }

  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem) {
    h1 {
      font-size: 22.5vw;
    }

    .start {
      display: none;
    }
  }
</style>
