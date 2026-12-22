<!--
ABOUTME: Draws one scene: every country as a shape, dot, tile or bar, moving smoothly from the scene before.
ABOUTME: Always animates from what is on screen now, so a new scene can arrive at any moment.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion, Tween } from 'svelte/motion';
  import { hasLegend, legendFor } from '../colour/legend.ts';
  import { inkOn, palette } from '../colour/palette.ts';
  import { paintCountries } from '../colour/paint.ts';
  import type { Iso3 } from '../data/contract.ts';
  import { capitalised, nameInText } from '../data/country-names.ts';
  import type { Dataset } from '../data/dataset.ts';
  import { factAbout, sceneTitle } from '../data/facts.ts';
  import { PATH_SCALE } from '../geometry/morph.ts';
  import { projectWorld, type WorldTopology } from '../geometry/world.ts';
  import { arrange, blendArrangements, legendRoom } from '../layout/arrange.ts';
  import { highlightLine } from '../layout/chart-pictures.ts';
  import { rectOf } from '../layout/drawing.ts';
  import { cellAt, moveCell, type Cell } from '../layout/matrix.ts';
  import { CODE_SHARE, fitsCode, isPresent, TILE, toTransform } from '../layout/placement.ts';
  import { barAt, firstPlaced, isArrowKey, nearest, nearestLine, nextBar, nextInDirection, nextNamed } from '../layout/pointing.ts';
  import type { Layout, Scene } from '../scene/scene.ts';
  import FigureWords from './FigureWords.svelte';
  import Legend from './Legend.svelte';
  import MatrixCells from './MatrixCells.svelte';
  import MatrixLoupe from './MatrixLoupe.svelte';

  interface Props {
    scene: Scene;
    data: Dataset;
    topology: WorldTopology;
    width: number;
    height: number;
    /** Missing while the figure only tells a story: then a country can be read, not chosen. */
    onpick?: (iso3: Iso3) => void;
    onpickpair?: (passport: Iso3, destination: Iso3) => void;
    duration?: number;
  }

  let { scene, data, topology, width, height, onpick, onpickpair, duration = 700 }: Props = $props();

  const id = $props.id();
  const POINTER_REACH = 14;
  /** Between lines there is only paper, so the closest one answers from further away. */
  const LINE_REACH = 40;
  const FADE_MS = 250;
  /** The whole world is a little more than twice as wide as it is high. */
  const WORLD_RATIO = 0.5;
  const pathTransform = `scale(${PATH_SCALE})`;
  const barLayouts: Layout[] = ['by-doors', 'by-people'];
  const layoutsWithoutGaps: Layout[] = [...barLayouts, 'by-year', 'matrix'];

  let svg: SVGSVGElement;
  let activeIndex = $state(-1);
  let activeCell = $state.raw<Cell>();

  const USUAL_TEXT = 18;
  const textScale = parseFloat(getComputedStyle(document.documentElement).fontSize) / USUAL_TEXT;
  const box = $derived({ width, height, textScale });
  const mapHeight = $derived(Math.min(height - legendRoom(box), Math.round(width * WORLD_RATIO)));
  const world = $derived(projectWorld(topology, data.countries, { width, height: mapHeight }));
  const target = $derived(arrange(scene, data, world, box));
  const paints = $derived(paintCountries(scene, data));
  const title = $derived(sceneTitle(scene, data));
  const legend = $derived(legendFor(scene, data));

  const motion = new Tween(untrack(() => target), { easing: cubicOut, interpolate: blendArrangements });
  const now = $derived(motion.current);
  const cameraTransform = $derived(
    toTransform({ x: now.camera.x, y: now.camera.y, scaleX: now.camera.zoom, scaleY: now.camera.zoom }),
  );

  let drawnLayout = untrack(() => scene.layout);
  $effect(() => {
    if (prefersReducedMotion.current && drawnLayout !== scene.layout) svg.animate({ opacity: [0, 1] }, FADE_MS);
    if (drawnLayout !== scene.layout) stopPointing();
    drawnLayout = scene.layout;
    // The space for the figure can change in the middle of a move, so a resize travels like any other change.
    motion.set(target, { duration: prefersReducedMotion.current ? 0 : duration });
  });

  // A list can leave out the country that was pointed at.
  $effect(() => {
    if (activeIndex >= 0 && !isPresent(target.placements[activeIndex])) stopPointing();
  });

  const isMap = $derived(scene.layout === 'map');
  const isBars = $derived(barLayouts.includes(scene.layout));
  const hasGaps = $derived(!layoutsWithoutGaps.includes(scene.layout));
  const showsCodes = $derived(!isMap && fitsCode(target.placements.find(isPresent)!));
  const subjectIndex = $derived(data.codes.indexOf(scene.subject));

  /** A line that is pointed at is named at its end, where the other names stand, so it needs no tooltip. */
  const highlight = $derived(target.lines && activeIndex >= 0 ? highlightLine(data.codes[activeIndex], scene, data, target, box) : undefined);

  /** Where the tooltip points, and what it says: a pair of countries in the grid, one country everywhere else. */
  const pointed = $derived.by(() => {
    if (target.matrix && activeCell) {
      const { left, top, starts, cell, order } = target.matrix;
      const [passport, destination] = [order[activeCell.row], order[activeCell.column]];
      const x = left + starts[activeCell.column] + cell / 2;
      const y = top + starts[activeCell.row];
      return { x, y, heading: '', facts: pairFacts(passport, destination) };
    }
    if (activeIndex < 0 || target.lines) return undefined;
    const iso3 = data.codes[activeIndex];
    const place = target.placements[activeIndex];
    const rules = onpick && iso3 !== scene.subject ? pairFacts(scene.subject, iso3) : [];
    return { x: place.x, y: rectOf(place).top, heading: data.country(iso3).name, facts: [factAbout(iso3, scene, data), ...rules] };
  });

  function pairFacts(first: Iso3, second: Iso3): string[] {
    if (first === second) return [`${data.country(first).name}, own country`];
    const [here, there] = [first, second].map((iso3) => nameInText(data.country(iso3)));
    const rule = (from: Iso3, to: Iso3) => data.category(data.access(scene.snapshot, from, to)).label.toLowerCase();
    return [`${here} to ${there}: ${rule(first, second)}`, `${there} to ${here}: ${rule(second, first)}`].map(capitalised);
  }

  function pointAt(event: MouseEvent) {
    const { left, top } = svg.getBoundingClientRect();
    const [x, y] = [event.clientX - left, event.clientY - top];
    if (target.matrix) activeCell = cellAt(target.matrix, x, y);
    else activeIndex = countryAt(x, y, event.target as Element);
  }

  function countryAt(x: number, y: number, element: Element): number {
    if (isBars) return barAt(target.placements, x);
    if (target.lines) {
      const { points, right } = target.lines;
      const names = highlight?.names ?? target.lines.names;
      const name = names.find(({ rect }) => rect.left <= x && x <= rect.right && rect.top <= y && y <= rect.bottom);
      if (name) return data.codes.indexOf(name.iso3);
      const inFront = [activeIndex, ...[scene.reader, ...names.map(({ iso3 }) => iso3)].map((iso3) => data.codes.indexOf(iso3))];
      return x <= right ? nearestLine(points, x, y, LINE_REACH, inFront) : nearest(target.placements, x, y, LINE_REACH);
    }
    const near = nearest(now.placements, x, y, POINTER_REACH);
    const beneath = data.codes.indexOf(element.closest<SVGElement>('[data-iso3]')?.dataset.iso3 ?? '');
    // Dots win over the large country beneath them, because they are harder to hit.
    const found = near >= 0 && target.placements[near].asDot ? near : beneath;
    return found >= 0 && isPresent(target.placements[found]) ? found : -1;
  }

  /** Where the keyboard starts: at the subject, or at the top left of a list without them. */
  const firstIndex = () => (isPresent(target.placements[subjectIndex]) ? subjectIndex : firstPlaced(target.placements));

  function stopPointing() {
    activeIndex = -1;
    activeCell = undefined;
  }

  function pick() {
    if (target.matrix && activeCell) onpickpair?.(target.matrix.order[activeCell.row], target.matrix.order[activeCell.column]);
    else if (activeIndex >= 0) onpick?.(data.codes[activeIndex]);
  }

  function onfocus() {
    if (target.matrix) {
      const row = target.matrix.order.indexOf(scene.subject);
      activeCell ??= { row, column: scene.other ? target.matrix.order.indexOf(scene.other) : row };
    } else if (activeIndex < 0) {
      activeIndex = firstIndex();
    }
  }

  const isLetter = ({ key, ctrlKey, metaKey, altKey }: KeyboardEvent) => /^\p{L}$/u.test(key) && !ctrlKey && !metaKey && !altKey;

  function onkeydown(event: KeyboardEvent) {
    const from = activeIndex < 0 ? firstIndex() : activeIndex;
    if (isArrowKey(event.key)) {
      event.preventDefault();
      if (target.matrix) activeCell = moveCell(activeCell ?? { row: 0, column: 0 }, event.key, data.codes.length);
      else activeIndex = (isBars ? nextBar : nextInDirection)(target.placements, from, event.key);
    } else if (!target.matrix && isLetter(event)) {
      // Arrow keys go by position and can miss a country, so every one can also be found by its first letter.
      const names = data.countries.map(({ name }, i) => (isPresent(target.placements[i]) ? name : ''));
      activeIndex = nextNamed(names, from, event.key);
    } else if (event.key === 'Enter') {
      pick();
    } else if (event.key === 'Escape') {
      stopPointing();
    }
  }
</script>

<div class="figure">
  {#if target.matrix}
    <div class={['cells', { waiting: !now.settled }]}>
      <MatrixCells
        plan={target.matrix}
        {data}
        snapshot={scene.snapshot}
        groupColours={target.matrix.order.map((iso3) => paints[data.codes.indexOf(iso3)].fill)}
        {width}
        {height}
      />
    </div>
  {/if}

  <svg
    bind:this={svg}
    class={{ 'is-map': isMap, 'can-pick': onpick, 'is-grid': target.matrix && onpickpair }}
    viewBox={`0 0 ${width} ${height}`}
    role="listbox"
    tabindex="0"
    aria-label={title}
    aria-activedescendant={activeIndex >= 0 ? `${id}-${data.codes[activeIndex]}` : undefined}
    onpointerdown={pointAt}
    onpointermove={pointAt}
    onpointercancel={stopPointing}
    onpointerleave={({ pointerType }) => pointerType !== 'touch' && stopPointing()}
    {onfocus}
    onblur={stopPointing}
    onclick={(event) => {
      pointAt(event);
      pick();
    }}
    {onkeydown}
  >
    <defs>
      <pattern
        id={`${id}-hatch`}
        width="4"
        height="4"
        patternUnits="userSpaceOnUse"
        patternTransform={`scale(${1 / PATH_SCALE}) rotate(45)`}
      >
        <rect width="1.2" height="4" fill={palette.access.A} />
      </pattern>
    </defs>

    <path class="land" aria-hidden="true" d={world.background} fill={palette.land} transform={cameraTransform} />
    <path class="land outlined" aria-hidden="true" d={world.noData} fill={palette.unknown} transform={cameraTransform} />

    <g class={['around', { waiting: !now.settled }]} aria-hidden="true">
      {#each now.under as { kind, d }}
        <path class={kind} {d} />
      {/each}
    </g>

    {#each data.countries as country, i (country.iso3)}
      {const place = $derived(now.placements[i])}
      {const paint = $derived(paints[i])}
      {const shape = $derived(world.shapes[i])}
      {const morph = $derived(place.asDot || !shape.outline ? shape.dot : shape.outline)}
      {const d = $derived(morph(place.tileness))}
      <g
        id={`${id}-${country.iso3}`}
        class={['country', { faded: paint.faded, active: i === activeIndex }]}
        data-iso3={country.iso3}
        role="option"
        aria-selected={i === subjectIndex}
        aria-label={`${country.name}${showsCodes ? `, ${country.iso3}` : ''}: ${factAbout(country.iso3, scene, data)}`}
        transform={toTransform(place)}
        display={isPresent(place) ? undefined : 'none'}
      >
        <path
          class={['shape', { gap: hasGaps, outlined: paint.outlined, dashed: paint.dashed, ringed: paint.ringed }]}
          transform={pathTransform}
          {d}
          fill={paint.fill}
        />
        {#if paint.hatched}
          <path class="hatch" transform={pathTransform} {d} fill={`url(#${id}-hatch)`} />
        {/if}
        {#if showsCodes && !paint.faded && place.tileness === 1}
          <text class="code" y={TILE * 0.14} font-size={TILE * CODE_SHARE} fill={inkOn(paint.fill)} stroke={paint.fill}>
            {country.iso3}
          </text>
        {/if}
      </g>
    {/each}

    <g class="disputed" aria-hidden="true" transform={cameraTransform}>
      <path class="casing" d={world.disputed} />
      <path class="dashes" d={world.disputed} />
    </g>

    <g class={['around', { waiting: !now.settled }]} aria-hidden="true">
      {#each highlight?.over ?? now.over as { kind, d }}
        {#if kind === 'link'}<path class="link-casing" {d} />{/if}
        <path class={kind} {d} />
      {/each}
      <FigureWords words={highlight?.words ?? now.words} />
    </g>
  </svg>

  {#if hasLegend(legend)}
    <div class={['legend', { waiting: !now.settled }]} style:top={`${target.bottom}px`}>
      <Legend content={legend} />
    </div>
  {/if}

  {#if pointed}
    <div
      class={['tooltip', { below: pointed.y < 110 }]}
      role="tooltip"
      style:left={`${Math.min(Math.max(pointed.x, 125), width - 125)}px`}
      style:top={`${pointed.y}px`}
    >
      {#if target.matrix && activeCell}
        <MatrixLoupe plan={target.matrix} {data} snapshot={scene.snapshot} cell={activeCell} />
      {/if}
      {#if pointed.heading}<strong>{pointed.heading}</strong>{/if}
      {#each pointed.facts as fact (fact)}<span>{fact}</span>{/each}
    </div>
  {/if}
  <!-- The grid has no option per cell, so the pair under the cursor is announced here. -->
  <p class="visually-hidden" aria-live="polite">{target.matrix && activeCell ? pointed?.facts.join('. ') : ''}</p>
</div>

<style>
  .figure {
    position: relative;
    width: 100%;
    height: 100%;
  }

  svg {
    display: block;
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    /* Phones would flash the whole picture when a country is tapped. */
    -webkit-tap-highlight-color: transparent;
  }

  .can-pick {
    cursor: pointer;
  }

  /* A finger drags the magnifier across the grid instead of scrolling the page. Two fingers still enlarge the page. */
  .is-grid {
    touch-action: pinch-zoom;
  }

  /* Browsers draw their own ring around a drawing that was tapped. */
  svg:focus:not(:focus-visible) {
    outline: none;
  }

  svg:focus-visible {
    outline: 3px solid var(--ink);
    outline-offset: 2px;
  }

  /* Words wait until the countries have arrived, then fade in. They leave at once. */
  .around,
  .legend,
  .cells {
    transition: opacity 300ms;
  }

  .waiting {
    opacity: 0;
    transition: none;
  }

  .shape {
    vector-effect: non-scaling-stroke;
    transition: fill 400ms;
  }

  .land,
  .gap {
    vector-effect: non-scaling-stroke;
    stroke: var(--paper);
    stroke-width: 0.75;
    stroke-linejoin: round;
  }

  .outlined {
    stroke: var(--ink);
    stroke-dasharray: 1.5 2.5;
  }

  .land,
  .disputed {
    opacity: 0;
    transition: opacity 300ms;
  }

  .is-map .land,
  .is-map .disputed {
    opacity: 1;
  }

  .disputed,
  .around path {
    fill: none;
    pointer-events: none;
  }

  /* A light line under dark dashes shows on any fill. */
  .casing,
  .dashes {
    vector-effect: non-scaling-stroke;
    stroke: var(--paper);
    stroke-width: 2;
  }

  .dashes {
    stroke: var(--ink);
    stroke-width: 1.25;
    stroke-dasharray: 3 3;
  }

  .hatch {
    pointer-events: none;
  }

  .country {
    transition: opacity 400ms;
  }

  .faded {
    opacity: 0.18;
  }

  .dashed {
    stroke: var(--ink);
    stroke-width: 2;
    stroke-dasharray: 4 3;
  }

  .ringed {
    stroke: var(--ink);
    stroke-width: 2.5;
    stroke-dasharray: none;
  }

  .active .shape {
    stroke: var(--ink);
    stroke-width: 2.5;
    stroke-dasharray: none;
  }

  .around .band {
    fill: var(--band);
  }

  .grid {
    stroke: var(--line);
  }

  .axis,
  .leader {
    stroke: var(--ink);
  }

  .pin {
    fill: var(--ink);
    stroke: var(--paper);
    stroke-width: 1.5;
  }

  .guide {
    stroke: var(--ink);
    stroke-width: 1.5;
    stroke-dasharray: 5 4;
  }

  .line {
    stroke: var(--ink);
    stroke-width: 1;
    opacity: 0.13;
  }

  .named-line {
    stroke: var(--ink);
    stroke-width: 2.5;
    stroke-linejoin: round;
  }

  .reader-line {
    stroke: var(--selected);
    stroke-width: 3.5;
    stroke-linejoin: round;
  }

  .around .active-plate {
    fill: var(--paper);
  }

  .active-casing {
    stroke: var(--paper);
    stroke-width: 9;
    stroke-linejoin: round;
  }

  .active-line,
  .active-reader-line {
    stroke: var(--ink);
    stroke-width: 4;
    stroke-linejoin: round;
  }

  .active-reader-line {
    stroke: var(--selected);
  }

  .frame {
    stroke: var(--selected);
    stroke-width: 2.5;
  }

  .link-casing {
    stroke: var(--paper);
    stroke-width: 7;
    stroke-linecap: round;
  }

  .link {
    stroke: var(--ink);
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  text {
    pointer-events: none;
  }

  /* The outline in the tile's own colour keeps the letters clear of the hatching. */
  .code {
    paint-order: stroke;
    stroke-width: 4;
    stroke-linejoin: round;
    text-anchor: middle;
    font-weight: 700;
    letter-spacing: 0.02em;
  }

  .legend {
    /* Larger letters in the browser make the legend larger, up to 1.5 times, so the picture keeps some room. */
    --rem: min(1rem, 27px);

    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    padding-top: calc(0.6 * var(--rem));
    background: var(--paper);
    font-size: calc(0.85 * var(--rem));
    line-height: 1.35;
    pointer-events: none;
  }

  .tooltip {
    position: absolute;
    z-index: 1;
    width: max-content;
    max-width: 250px;
    padding: 0.5rem 0.65rem;
    border-radius: 0.25rem;
    background: var(--ink);
    color: var(--paper);
    font-size: 0.85rem;
    line-height: 1.3;
    translate: -50% calc(-100% - 0.75rem);
    pointer-events: none;
  }

  .tooltip.below {
    translate: -50% 1.75rem;
  }

  .tooltip strong,
  .tooltip span {
    display: block;
  }

  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem) {
    .legend {
      padding-top: calc(0.4 * var(--rem));
      font-size: calc(0.7 * var(--rem));
    }
  }

  @media (max-height: 24rem) {
    .legend {
      padding-top: calc(0.4 * var(--rem));
      font-size: calc(0.67 * var(--rem));
    }
  }
</style>
