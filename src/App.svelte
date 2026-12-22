<!--
ABOUTME: The whole page: the first screen, the story with the pinned picture beside it, the explorer and the notes.
ABOUTME: Scrolling moves the store to a step; the URL always describes what is on screen, and Back returns to it.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import EndMatter from './components/EndMatter.svelte';
  import Explorer from './components/Explorer.svelte';
  import Opening from './components/Opening.svelte';
  import Stage from './components/Stage.svelte';
  import Story from './components/Story.svelte';
  import type { Site } from './data/load.ts';
  import { observeSteps } from './scene/observe-steps.ts';
  import { steps } from './scene/steps.ts';
  import { SceneStore, type Place } from './scene/store.svelte.ts';
  import { readUrl, writeUrl } from './scene/url.ts';

  let { site, place = { step: null, reader: null, detour: null, compared: null } }: { site: Site; place?: Place } = $props();

  const store = untrack(() => new SceneStore(steps, site.data, place));

  $effect(() => {
    history.replaceState(history.state, '', writeUrl(location.href, store.place));
  });

  function comeBack({ state }: PopStateEvent) {
    const isNote = document.querySelector('footer')!.contains(document.getElementById(location.hash.slice(1)));
    if (isNote) return;
    const linked = readUrl(location.href, steps.map(({ id }) => id), (iso3) => site.data.has(iso3));
    store.goTo({ ...linked, cameFrom: state?.cameFrom });
    // The browser goes to the start of the step. On a screen of another width the line is somewhere else.
    if (state?.left?.width === innerWidth) requestAnimationFrame(() => scrollTo({ top: state.left.top, behavior: 'instant' }));
  }
</script>

<svelte:window onpopstate={comeBack} />

<div class="page" {@attach observeSteps((id) => store.goToStep(id))}>
  <Opening
    data={site.data}
    reader={store.reader}
    passport={store.passport}
    step={steps[0].id}
    onpick={(iso3) => store.choosePassport(iso3)}
  />

  <main>
    <!-- First in the page, so that a keyboard reaches the picture and its links before the whole story. -->
    <div class="stage">
      <Stage {site} {store} />
    </div>
    <div class="story">
      <Story {site} {store} />
      <Explorer {store} />
    </div>
  </main>
</div>

<EndMatter {site} />

<style>
  /* The step that crosses this line sets the picture: see observe-steps.ts. */
  .page {
    --reading-line: 40%;
  }

  main {
    display: grid;
    grid-template-columns: minmax(18rem, 22.5rem) minmax(0, 1fr);
    gap: 2.25rem;
    max-width: 116rem;
    margin: 0 auto;
    padding: 0 max(1rem, env(safe-area-inset-right)) 0 var(--left-edge);
  }

  .story {
    grid-area: 1 / 1;
  }

  .stage {
    position: sticky;
    grid-area: 1 / 2;
    top: 0;
    height: 100svh;
  }

  /* A phone held sideways has room for both columns when each gives way a little. */
  @media (max-width: 58rem) and (orientation: landscape) {
    main {
      grid-template-columns: min(17rem, 45%) minmax(0, 1fr);
      gap: 1rem;
      padding-left: max(1rem, env(safe-area-inset-left));
    }
  }

  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem) {
    /* The line sits below the picture, which is pinned to the top. */
    .page {
      --reading-line: 65%;
    }

    main {
      display: flex;
      flex-direction: column;
      gap: 0;
      padding: 0 1rem;
    }

    /* Keeps one height for every scene, so nothing jumps, and lets the words show through where the panel ends. */
    .stage {
      z-index: 2;
      height: 58svh;
      margin: 0 -1rem;
      padding: 0 1rem;
      pointer-events: none;
    }
  }

  /* A window enlarged to 400% has no room for the words under the picture, so they pass over it. */
  @media (max-width: 30rem) and (max-height: 17rem) {
    .stage {
      z-index: 0;
      height: 100svh;
    }

    .story {
      z-index: 1;
      pointer-events: none;
    }
  }
</style>
