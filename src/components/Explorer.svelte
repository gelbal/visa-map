<!--
ABOUTME: The last stop of the page: the reader asks their own questions, and the picture beside it answers.
ABOUTME: On a desktop every control is visible. On a phone they sit in a sheet that slides over the picture.
-->
<script lang="ts">
  import type { Iso3 } from '../data/contract.ts';
  import { articleOf, nameInText } from '../data/country-names.ts';
  import { dateLabel, ruleInWords } from '../data/facts.ts';
  import { comparisonSentence, dateNote } from '../data/sentences.ts';
  import type { Who } from '../data/slots.ts';
  import { regionIds, regions } from '../geometry/regions.ts';
  import {
    arrangedAs, arrangements, chooseArrangement, chooseColour, chooseYear, colourNames, directionNames, startingPoints, usesDirection,
    type Arranged, type StartingPoint,
  } from '../scene/choices.ts';
  import { baseScene, directions, type Colour } from '../scene/scene.ts';
  import { EXPLORER } from '../scene/steps.ts';
  import type { SceneStore } from '../scene/store.svelte.ts';
  import { canShow } from '../scene/support.ts';
  import Choice from './Choice.svelte';
  import CountryInText from './CountryInText.svelte';
  import CountryPanel from './CountryPanel.svelte';

  let { store }: { store: SceneStore } = $props();

  const id = $props.id();
  const panels = { subject: `${id}-subject`, other: `${id}-other`, passport: `${id}-passport` };
  const data = $derived(store.data);
  const scene = $derived(store.scene);
  const subject = $derived(data.country(scene.subject));
  const other = $derived(scene.other ? data.country(scene.other) : undefined);
  /** The reader's own country, orange in every picture, when the sentence is about two others. */
  const passport = $derived([scene.subject, scene.other].includes(store.passport) ? undefined : data.country(store.passport));
  const note = $derived(dateNote(scene.snapshot, data));
  const isHere = $derived(store.step === EXPLORER && !store.isPastStory);
  let isOpen = $state(false);
  let isCopied = $state(false);

  const arrangementOptions = Object.entries(arrangements).map(([value, label]) => ({ value: value as Arranged, label }));
  const colourOptions = Object.entries(colourNames).map(([value, label]) => ({ value: value as Colour, label }));
  const directionOptions = directions.map((value) => ({ value, label: directionNames[value] }));
  const regionOptions = regionIds.map((value) => ({ value, label: regions[value].label }));
  const years = $derived(
    data.meta.snapshots.filter(({ id }) => canShow(scene, id, data)).map(({ id }) => ({ value: id, label: dateLabel(id, data) })),
  );
  const backTo = $derived(store.cameFrom ?? store.steps.at(-2)!.id);

  function open(point: StartingPoint) {
    store.explore(point.scene(store.passport, data));
  }

  /** The same colours as in the picture. After a swap the reader's country comes second. */
  const toneOf = (iso3: Iso3 | null): Who => (iso3 === store.passport ? 'reader' : 'other');

  /** Whatever its place in the sentence, the reader's country stands for their passport in the whole story. */
  function change(place: 'subject' | 'other', iso3: Iso3 | null) {
    if (iso3 && scene[place] === store.passport) store.choosePassport(iso3);
    else store.explore({ [place]: iso3 });
  }

  async function copyLink() {
    await navigator.clipboard.writeText(location.href);
    isCopied = true;
    setTimeout(() => (isCopied = false), 2500);
  }
</script>

<section id={EXPLORER} data-step>
  <h2>Explore it yourself</h2>
  <p class="pair" data-needs-script>
    Look at {articleOf(subject)}<CountryInText name={subject.name} tone={toneOf(scene.subject)} panel={panels.subject} />
    together with {other ? articleOf(other) : ''}<CountryInText name={other?.name ?? 'any country'} tone={toneOf(scene.other)} panel={panels.other} mark="." />
    {#if passport}
      The orange one is {articleOf(passport)}<CountryInText name={passport.name} tone="reader" panel={panels.passport} mark="." />
    {/if}
  </p>
  {#if scene.other}
    <p>
      {ruleInWords(scene.subject, scene.other, scene.snapshot, data)}
      {ruleInWords(scene.other, scene.subject, scene.snapshot, data)}
      {#if data.snapshot(scene.snapshot).comparable.opensDoor}
        {comparisonSentence(scene.subject, scene.other, scene.snapshot, data, usesDirection(scene) ? scene.direction : 'out')}
      {/if}
      <button type="button" class="plain" onclick={() => store.explore({ subject: scene.other!, other: scene.subject })}>Swap the two</button>
    </p>
  {/if}
  <p><a href={`#${backTo}`}>Back to the story</a>, or <a href="#top">start it again from the top</a>.</p>

  <ul class="starts" data-needs-script>
    {#each startingPoints as point (point.label)}
      <li>
        <button type="button" onclick={() => open(point)}><strong>{point.label}</strong> {point.text}</button>
      </li>
    {/each}
  </ul>

  <button
    type="button"
    data-needs-script
    class={['handle', { here: isHere }]}
    aria-expanded={isOpen}
    aria-controls={`${id}-sheet`}
    onclick={() => (isOpen = !isOpen)}
  >
    {isOpen ? 'Hide the controls' : 'Change the picture'}
  </button>

  <div id={`${id}-sheet`} class={['sheet', { open: isOpen && isHere }]} role="group" aria-label="Controls" data-needs-script>
    <Choice
      question="Colour shows"
      options={colourOptions}
      value={scene.colour}
      onchoose={(colour) => store.explore(chooseColour(scene, colour, data))}
    />
    <Choice
      question="Arrange as"
      options={arrangementOptions}
      value={arrangedAs(scene)}
      onchoose={(choice) => store.explore(chooseArrangement(scene, choice))}
    />
    {#if usesDirection(scene)}
      <Choice
        question={`Read ${nameInText(data.country(scene.subject))}`}
        options={directionOptions}
        value={scene.direction}
        onchoose={(direction) => store.explore({ direction })}
      />
    {/if}
    {#if scene.layout === 'map'}
      <Choice question="Zoom to" options={regionOptions} value={scene.focus} onchoose={(focus) => store.explore({ focus })} />
    {/if}
    {#if years.length > 0}
      <Choice
        question="Rules of"
        options={years}
        value={data.snapshotId(scene.snapshot)}
        onchoose={(id) => store.explore(chooseYear(scene, id, data))}
      />
    {/if}

    <div class="actions">
      <button type="button" class="plain" onclick={copyLink}>{isCopied ? 'Link copied' : 'Copy a link to this view'}</button>
      {#if store.isDetour}
        <button type="button" class="plain" onclick={() => store.explore({ ...baseScene, subject: store.passport })}>
          Reset the picture
        </button>
      {/if}
    </div>
    {#if note}<p class="aside">{note}</p>{/if}
  </div>

  <CountryPanel
    id={panels.subject}
    countries={data.countries}
    value={scene.subject}
    label="Look at"
    tone={toneOf(scene.subject)}
    onpick={(iso3) => change('subject', iso3)}
  />
  <CountryPanel
    id={panels.other}
    countries={data.countries}
    value={scene.other}
    placeholder="any country"
    label="together with"
    tone={toneOf(scene.other)}
    canClear
    onpick={(iso3) => change('other', iso3)}
  />
  <CountryPanel
    id={panels.passport}
    countries={data.countries}
    value={store.passport}
    label="The orange one is"
    tone="reader"
    onpick={(iso3) => store.choosePassport(iso3!)}
  />
</section>

<style>
  section {
    min-height: 100svh;
    padding: 3rem 0;
  }

  h2 {
    margin: 0 0 0.75rem;
    font-size: 1.95rem;
    font-weight: 800;
    line-height: 1.12;
    letter-spacing: -0.015em;
  }

  p {
    margin: 0 0 0.75rem;
  }

  /* The lines stand apart, so a finger does not hit the country above. */
  .pair {
    line-height: 2;
  }

  /* Tall enough for a finger, without more space between the lines. */
  p a {
    display: inline-block;
    margin: -0.6rem 0;
    padding: 0.6rem 0;
  }

  .starts {
    margin: 0 0 1.5rem;
    padding: 0;
    border-top: 2px solid var(--ink);
    list-style: none;
  }

  .starts button {
    width: 100%;
    min-height: 2.75rem;
    padding: 0.5rem 0;
    border: 0;
    border-bottom: 1px solid var(--line);
    background: none;
    color: inherit;
    font: inherit;
    font-size: 0.95rem;
    line-height: 1.3;
    text-align: left;
    cursor: pointer;
  }

  .starts strong {
    display: block;
    font-size: 1.1rem;
  }

  @media (hover: hover) {
    .starts button:hover {
      background: var(--hover);
    }
  }

  .plain {
    justify-self: start;
    min-height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 0.95rem;
    text-decoration: underline;
    text-underline-offset: 0.18em;
    cursor: pointer;
  }

  .actions {
    display: flex;
    gap: 0 1.5rem;
  }

  .aside {
    color: var(--quiet-ink);
    font-size: 0.85rem;
    line-height: 1.4;
  }

  .handle {
    display: none;
  }

  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem) {
    section {
      scroll-margin-top: 57svh;
      min-height: 60svh;
      padding: 1rem 0 5rem;
    }

    h2 {
      font-size: 1.6rem;
    }

    /* Lands between the pinned picture and the button at the bottom, also when the keyboard brings it into view. */
    .starts button,
    p button,
    p a {
      scroll-margin: 59svh 0 4rem;
    }

    .handle.here {
      position: fixed;
      z-index: 4;
      right: 0;
      bottom: 0;
      left: 0;
      display: block;
      min-height: calc(3.25rem + env(safe-area-inset-bottom));
      padding-bottom: env(safe-area-inset-bottom);
      border: 0;
      background: var(--ink);
      color: var(--paper);
      font: inherit;
      font-weight: 700;
    }

    .sheet {
      position: fixed;
      z-index: 3;
      right: 0;
      bottom: calc(3.25rem + env(safe-area-inset-bottom));
      left: 0;
      visibility: hidden;
      /* Ends under the picture, whose legend explains what the controls change. */
      max-height: calc(44svh - 3.25rem - env(safe-area-inset-bottom));
      padding: 1rem 1rem 1.5rem;
      overflow-y: auto;
      overscroll-behavior: contain;
      border-top: 2px solid var(--ink);
      background: var(--paper);
      translate: 0 100%;
      transition: translate 250ms, visibility 250ms;
    }

    .sheet.open {
      visibility: visible;
      translate: 0 0;
    }
  }

  /* As in Story.svelte. */
  @media (max-width: 30rem) and (max-height: 17rem) {
    section {
      scroll-margin-top: -65svh;
      margin: 0 -1rem;
      padding: 131svh 1rem 5rem;
      background: linear-gradient(transparent 130svh, var(--paper) 130svh);
    }

    section > * {
      pointer-events: auto;
    }

    .starts button,
    p button,
    p a {
      scroll-margin: 1rem 0 4rem;
    }
  }

  @media (max-width: 52rem) and (orientation: portrait) and (prefers-reduced-motion: reduce), (max-width: 30rem) and (prefers-reduced-motion: reduce) {
    .sheet {
      transition: none;
    }
  }
</style>
