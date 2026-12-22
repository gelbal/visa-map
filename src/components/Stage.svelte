<!--
ABOUTME: The pinned part of the page: the picture and one way into the explorer.
ABOUTME: Measures the space it has and hands the current scene to the figure.
-->
<script lang="ts">
  import type { Iso3 } from '../data/contract.ts';
  import { nameInText } from '../data/country-names.ts';
  import { sceneTitle } from '../data/facts.ts';
  import type { Site } from '../data/load.ts';
  import { EXPLORER } from '../scene/steps.ts';
  import type { SceneStore } from '../scene/store.svelte.ts';
  import WorldFigure from './WorldFigure.svelte';

  let { site, store }: { site: Site; store: SceneStore } = $props();

  const data = $derived(site.data);
  const scene = $derived(store.scene);
  const isExploring = $derived(store.step === EXPLORER);
  let width = $state(0);
  let height = $state(0);

  /** Pairs the country the picture is about with another one. Pressing the same one again lets go of it. */
  function pairWith(iso3: Iso3) {
    if (iso3 !== scene.subject) store.explore({ other: iso3 === scene.other ? null : iso3 });
  }

  function pairInGrid(passport: Iso3, destination: Iso3) {
    if (passport !== destination) store.explore({ subject: passport, other: destination });
  }

  /** The step is left as an entry of its own in the browser's history, so Back returns to it, and to the line that was read. */
  function takeAlong(event: MouseEvent) {
    event.preventDefault();
    history.replaceState({ ...history.state, left: { top: scrollY, width: innerWidth } }, '', location.href);
    history.pushState({ cameFrom: store.step }, '', location.href);
    store.enterExplorer(EXPLORER);
    document.getElementById(EXPLORER)!.scrollIntoView();
  }
</script>

<div class={['panel', { low: scene.layout === 'map' && !isExploring, exploring: isExploring }]}>
  <div class="bar">
    {#if isExploring}
      <p class="title">{sceneTitle(scene, data)}</p>
    {:else}
      <a href={`#${EXPLORER}`} onclick={takeAlong}>Explore this picture</a>
    {/if}
  </div>

  <div class="visual" bind:clientWidth={width} bind:clientHeight={height}>
    {#if width > 0 && height > 0}
      <WorldFigure
        {scene}
        {data}
        topology={site.topology}
        {width}
        {height}
        onpick={isExploring ? pairWith : undefined}
        onpickpair={isExploring ? pairInGrid : undefined}
      />
    {:else}
      <p class="loading" data-needs-script>The picture is loading. Until it is here, the story follows {nameInText(data.country(scene.reader))}.</p>
    {/if}
    <noscript><p>A moving picture stands here when JavaScript runs. The story reads without it.</p></noscript>
  </div>
</div>

<p class="visually-hidden" aria-live="polite">{isExploring ? sceneTitle(scene, data) : ''}</p>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 0.75rem 0 1rem;
  }

  .bar {
    display: flex;
    justify-content: end;
    align-items: center;
    min-height: 2.75rem;
  }

  a {
    font-size: 0.95rem;
    line-height: 2.75rem;
    white-space: nowrap;
  }

  .title {
    margin: 0;
    color: var(--quiet-ink);
    font-size: 0.95rem;
    line-height: 1.25;
    text-align: right;
    text-wrap: balance;
  }

  .visual {
    flex: 1;
    min-height: 0;
  }

  /* On a quick connection the picture is there before anybody could read this. */
  .loading {
    margin: 1rem 0;
    color: var(--quiet-ink);
    font-size: 0.95rem;
    animation: appear 300ms 700ms backwards;
  }

  :global(body:has(.load-error)) .loading {
    display: none;
  }

  @keyframes appear {
    from {
      opacity: 0;
    }
  }

  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem) {
    /* The picture takes only the height it needs, so the words get the rest of the screen. */
    .panel {
      height: 58svh;
      padding: 0 0 0.25rem;
      background: var(--paper);
      pointer-events: auto;
    }

    /* On the lowest screens, and with large text, the legend needs the rest. Story.svelte lands its words by the same rule. */
    @media (min-height: 28rem) {
      .panel.low {
        height: 43svh;
      }
    }

    .panel.exploring {
      height: 56svh;
    }

    a {
      font-size: 0.85rem;
    }

    .title {
      width: 100%;
      font-size: 0.85rem;
      text-align: left;
    }
  }

  /* See App.svelte: the words pass over a picture as high as the screen. */
  @media (max-width: 30rem) and (max-height: 17rem) {
    .panel,
    .panel.low,
    .panel.exploring {
      height: 100svh;
    }
  }
</style>
