<!--
ABOUTME: The pinned part of the page: the picture, whose passport is orange, and one way into the explorer.
ABOUTME: Measures the space it has and hands the current scene to the figure.
-->
<script lang="ts">
  import type { Iso3 } from '../data/contract.ts';
  import { sceneTitle } from '../data/facts.ts';
  import type { Site } from '../data/load.ts';
  import { EXPLORER } from '../scene/steps.ts';
  import type { SceneStore } from '../scene/store.svelte.ts';
  import ReaderMark from './ReaderMark.svelte';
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

  /** The step is left as an entry of its own in the browser's history, so Back returns to it. */
  function takeAlong(event: MouseEvent) {
    event.preventDefault();
    history.pushState({ cameFrom: store.step }, '', location.href);
    store.enterExplorer(EXPLORER);
    document.getElementById(EXPLORER)!.scrollIntoView();
  }
</script>

<div class={['panel', { low: scene.layout === 'map' && !isExploring, exploring: isExploring }]}>
  <div class="bar">
    <ReaderMark
      countries={data.countries}
      reader={store.reader}
      following={data.country(store.passport)}
      onpick={(iso3) => store.choosePassport(iso3)}
    />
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
    gap: 1rem;
    justify-content: space-between;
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

  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem) {
    /* The picture takes only the height it needs, so the words get the rest of the screen. */
    .panel {
      height: 58svh;
      padding: 0 0 0.25rem;
      background: var(--paper);
      pointer-events: auto;
    }

    .panel.low {
      height: 43svh;
    }

    .panel.exploring {
      height: 56svh;
    }

    a {
      font-size: 0.85rem;
    }

    .exploring .bar {
      flex-wrap: wrap;
      gap: 0 1rem;
    }

    .title {
      width: 100%;
      margin-bottom: 0.35rem;
      font-size: 0.85rem;
      text-align: left;
    }
  }
</style>
