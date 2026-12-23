<!--
ABOUTME: The first screen: the title, one question, and every passport as a bar with the reader's in orange.
ABOUTME: The bars show three pictures of the same countries, one after another, until the reader takes over.
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import type { Iso3 } from '../data/contract.ts';
  import type { Dataset } from '../data/dataset.ts';
  import { pictures, type SkylinePicture } from '../layout/skyline.ts';
  import { OpeningShow } from '../scene/opening-show.svelte.ts';
  import Choice from './Choice.svelte';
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
  const labels: Record<SkylinePicture, string> = { doors: 'Doors', people: 'People', groups: 'Groups' };
  const captions = $derived<Record<SkylinePicture, string>>({
    doors: `Each bar is a passport. The taller, the more places let it in. The orange one is ${reader ? 'yours' : following}.`,
    people: `The taller, the more doors. The wider, the more people. The orange line is ${reader ? 'yours' : following}.`,
    groups: 'In a group, most doors are two-way. Its name says where most members are. Grey has no group.',
  });

  const show = new OpeningShow();
  /** The page arrives with its text before it can respond, so the controls wait. */
  const isPrerendered = typeof window === 'undefined';
  let explanation: HTMLElement;
  let isExplained = $state(false);
  let isReading = $state(false);
  let isChoosing = $state(false);
  let visibility = $state<DocumentVisibilityState>('visible');

  onMount(() => {
    // The caption says what moves and the button stops it, so nothing moves unless both can be seen.
    const watching = new IntersectionObserver((entries) => (isExplained = entries.at(-1)!.intersectionRatio > 0.98), { threshold: [0, 0.98, 1] });
    watching.observe(explanation);
    if (!prefersReducedMotion.current && !location.hash) show.start();
    return () => watching.disconnect();
  });

  $effect(() => {
    show.isFree = isExplained && !isReading && !isChoosing && visibility === 'visible';
  });
  $effect(() => show.run());
  // The setting can change while the page is open. The play button still works afterwards.
  $effect(() => {
    if (prefersReducedMotion.current) untrack(() => show.pause());
  });
  // The tag carries the name of the passport, so it may not travel from the bar of another one.
  $effect.pre(() => {
    passport;
    untrack(() => show.settle());
  });

  function read(isStarting: boolean) {
    isReading = isStarting;
    if (isStarting) show.settle();
  }
</script>

<svelte:document bind:visibilityState={visibility} />

<header id="top" data-step={step}>
  <h1>Who lets whom&nbsp;in</h1>
  <p class="line">The visa rules between {data.countries.length} countries, and the groups they form</p>

  <div class="question">
    <PassportPicker countries={data.countries} value={reader} placeholder={following} label="I hold a passport from" bind:isOpen={isChoosing} {onpick} />
  </div>

  <div class="skyline" inert={isPrerendered}>
    <Skyline {data} reader={passport} picture={show.picture} isGliding={show.isGliding && !isReading} isSlow={show.isPlaying} onread={read} />
  </div>
  <div class="explanation" bind:this={explanation}>
    <!-- Together in one place, so the longest decides the height and nothing moves when the caption changes. -->
    <div class="captions" aria-live={show.isPlaying ? 'off' : 'polite'}>
      {#each pictures as picture (picture)}
        <p class={{ waiting: picture !== show.picture }}>{captions[picture]}</p>
      {/each}
    </div>
    <div class="pictures" data-needs-script inert={isPrerendered}>
      <button type="button" aria-label={show.isPlaying ? 'Pause the pictures' : 'Play the pictures'} onclick={() => show.toggle()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={show.isPlaying ? 'M5 3H10V21H5ZM14 3H19V21H14Z' : 'M6 3L20 12L6 21Z'} /></svg>
      </button>
      <Choice
        question="What the bars show"
        options={pictures.map((picture) => ({ value: picture, label: labels[picture] }))}
        value={show.picture}
        onchoose={(picture) => show.choose(picture)}
      />
    </div>
  </div>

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
    display: flex;
    flex-direction: column;
    min-height: 100svh;
    padding: clamp(1.25rem, 3vw, 2.75rem) var(--right-edge) 0.75rem var(--left-edge);
    /* The title fills a phone. A wider system font would widen the page with it until the typeface is there. */
    overflow-x: clip;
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
    text-wrap: balance;
  }

  /* Above the bars, so the list of the picker can lie on them. */
  .question {
    position: relative;
    z-index: 1;
    margin: auto 0;
    padding: clamp(0.5rem, 2.2svh, 1.25rem) 0;
    font-size: clamp(1.6rem, 3.1vw, 2.9rem);
    font-weight: 700;
    line-height: 1.15;
  }

  .skyline {
    /* The bars get the height that the words leave, so the first screen holds the caption and the buttons too. */
    display: flex;
    flex: 1 0 auto;
    flex-direction: column;
    max-height: max(38svh, 7.5rem);
    /* The space above is for the tag of a bar that reaches the top. */
    margin: 1.25rem calc(-1 * var(--right-edge)) 0 calc(-1 * var(--left-edge));
  }

  .explanation {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0 2rem;
    min-height: 3.25rem;
  }

  .captions {
    display: grid;
    align-items: center;
  }

  .captions p {
    grid-area: 1 / 1;
    margin: 0;
    color: var(--quiet-ink);
    font-size: 0.85rem;
    line-height: 1.35;
    text-wrap: pretty;
  }

  .waiting {
    visibility: hidden;
  }

  .pictures {
    display: flex;
    flex: none;
  }

  /* The caption asks the question for everyone who sees it. */
  .pictures :global(fieldset) {
    flex: 1;
    margin: 0;
  }

  .pictures :global(legend) {
    position: absolute;
    clip-path: inset(50%);
  }

  button {
    min-width: 2.75rem;
    min-height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
  }

  button svg {
    display: block;
    width: 1.1rem;
    margin: auto;
    fill: currentColor;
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

    .line {
      margin-top: 0.7rem;
    }

    /* One line on the narrowest phones too. */
    .question {
      font-size: clamp(1.3rem, 7.4vw, 1.6rem);
    }

    /* Long names take two lines. */
    .skyline {
      margin-top: 2.6rem;
    }

    .explanation {
      display: block;
    }

    .captions {
      align-items: start;
      margin: 0.35rem 0;
    }

    .pictures {
      margin-left: -0.6rem;
    }

    .pictures :global(label) {
      flex: 1 1 auto;
      text-align: center;
    }

    .pictures :global(span) {
      padding-inline: 0.2rem;
      font-size: 0.85rem;
      line-height: 1.35;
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

    .skyline {
      --lowest: 4rem;

      margin-top: 1.85rem;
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
