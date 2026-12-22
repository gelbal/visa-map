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
  <p class="line">The visa rules between {data.countries.length} countries, and the groups they form</p>

  <div class="question">
    <PassportPicker countries={data.countries} value={reader} placeholder={following} label="I hold a passport from" {onpick} />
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
    --field-ink: var(--on-selected);
    --field-border: var(--selected);

    position: relative;
    display: grid;
    grid-template-rows: auto auto 1fr auto auto;
    min-height: 100svh;
    padding: clamp(1.25rem, 3vw, 2.75rem) var(--right-edge) 0.75rem var(--left-edge);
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

  .skyline {
    height: clamp(7rem, 24svh, 17rem);
    margin: 0 calc(-1 * var(--right-edge)) 0 calc(-1 * var(--left-edge));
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
    right: var(--right-edge);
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

  @media (hover: hover) {
    .start:hover svg {
      translate: 0 0.35rem;
    }
  }

  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem) {
    h1 {
      font-size: 22.5vw;
    }

    /* One line on the narrowest phones too. */
    .question {
      font-size: clamp(1.3rem, 7.4vw, 1.6rem);
    }

    .skyline {
      height: clamp(5rem, 24svh, 17rem);
    }

    .start {
      display: none;
    }
  }

  /* A phone held sideways is low, so the title takes one line and the bars get what is left. */
  @media (max-height: 30rem) and (orientation: landscape) {
    header {
      padding-top: 1rem;
    }

    h1 {
      max-width: none;
      font-size: min(18svh, 9vw);
      line-height: 1;
    }

    .line {
      margin-top: 0.25rem;
    }

    .question {
      padding: 0.5rem 0;
      font-size: 1.4rem;
    }

    .start {
      top: 1rem;
      font-size: 1rem;
    }

    .start svg {
      width: 2.5rem;
    }
  }
</style>
