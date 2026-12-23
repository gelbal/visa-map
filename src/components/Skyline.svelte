<!--
ABOUTME: Every country as a bar across the first screen, with the reader's in orange and its name on a tag.
ABOUTME: The browser moves the bars from one picture to the next. Pointer, finger and keyboard read them, and never pick.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { paintCountries } from '../colour/paint.ts';
  import { palette } from '../colour/palette.ts';
  import type { Iso3 } from '../data/contract.ts';
  import type { Dataset } from '../data/dataset.ts';
  import { rectOf } from '../layout/drawing.ts';
  import { overlap } from '../layout/labels.ts';
  import { TILE, type Placement } from '../layout/placement.ts';
  import { barAt, isLetter, nextBar, nextNamed } from '../layout/pointing.ts';
  import { laySkyline, SIDE, skylineFact, skylineScene, type SkylinePicture } from '../layout/skyline.ts';

  interface Props {
    data: Dataset;
    reader: Iso3;
    picture: SkylinePicture;
    /** Whether the bars travel to a picture. Otherwise they are in their places at once. */
    isGliding: boolean;
    /** Slow while the pictures follow each other, quicker when the reader asked for one. */
    isSlow: boolean;
    /** Says whether somebody is reading the bars, or has the keyboard on them. */
    onread: (isReading: boolean) => void;
  }

  let { data, reader, picture, isGliding, isSlow, onread }: Props = $props();

  const FADE_MS = 250;
  const names = $derived(data.countries.map(({ name }) => name));
  const skyline = $derived(laySkyline(picture, data));
  const bars = $derived(skyline.bars);
  const paints = $derived(paintCountries(skylineScene(picture, reader), data));

  let plot: HTMLElement;
  let svg: SVGSVGElement;
  let line: SVGPathElement;
  /** Whether the keyboard is on the bars. A click leaves the focus here too, but its reader may be gone. */
  let hasKeyboard = false;
  let tags: HTMLElement;
  let width = $state(0);
  let height = $state(0);
  let isCrowded = $state(false);
  let active = $state(-1);
  const own = $derived(data.codes.indexOf(reader));
  const spoken = $derived(active < 0 ? own : active);
  const position = $derived(bars.filter(({ x }) => x <= bars[spoken].x).length);

  let drawn = untrack(() => picture);
  $effect(() => {
    if (prefersReducedMotion.current && drawn !== picture) svg.animate({ opacity: [0, 1] }, FADE_MS);
    drawn = picture;
  });

  // The reader's tag steps back while the tag of another bar takes its room.
  $effect(() => {
    [skyline, width, height];
    const [mine, other] = [own, active].map((index) => tags.querySelector(`[data-index="${index}"]`)?.getBoundingClientRect());
    isCrowded = own !== active && mine !== undefined && other !== undefined && overlap(mine, other);
  });

  /** Digits that count, not decimals: the smallest population is a ten-millionth of the width. */
  const short = (value: number) => +value.toPrecision(7);
  const placed = ({ x, y, scaleX, scaleY }: Placement) => `translate(${short(x)}px, ${short(y)}px) scale(${short(scaleX)}, ${short(scaleY)})`;
  const share = (length: number) => short(length / SIDE);
  const fact = (index: number) => skylineFact(picture, data.codes[index], data);

  function read(index: number) {
    active = index;
    onread(index >= 0 || hasKeyboard);
  }

  /** Reads the bar that comes to rest under the pointer, because reading ends a move. */
  function readAt({ clientX, clientY }: PointerEvent) {
    const { left, top } = svg.getBoundingClientRect();
    const [x, y] = [((clientX - left) / width) * SIDE, ((clientY - top) / height) * SIDE];
    // The reader's line is wider than a bar on a narrow screen, and all of it stands for their country.
    const reach = (parseFloat(getComputedStyle(line).strokeWidth) / 2 / width) * SIDE;
    const isOnLine = Math.abs(x - bars[own].x) <= reach && y >= rectOf(bars[own]).top;
    read(isOnLine ? own : barAt(bars, x));
  }

  function onkeydown(event: KeyboardEvent) {
    const next = nextFor(event);
    if (next === undefined) return;
    event.preventDefault();
    hasKeyboard = true;
    read(next);
  }

  function nextFor(event: KeyboardEvent): number | undefined {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        return nextBar(bars, spoken, 'ArrowRight');
      case 'ArrowLeft':
      case 'ArrowDown':
        return nextBar(bars, spoken, 'ArrowLeft');
      case 'Home':
        return barAt(bars, 0);
      case 'End':
        return barAt(bars, SIDE);
    }
    return isLetter(event) ? nextNamed(names, spoken, event.key) : undefined;
  }
</script>

<!-- A finger that was lifted leaves its tag for reading, until it touches something else. -->
<svelte:window
  onpointerdown={({ target }) => active >= 0 && !plot.contains(target as Node) && read(-1)}
  onkeydown={({ key }) => key === 'Escape' && active >= 0 && read(-1)}
/>

{#snippet tag(index: number, kind: string)}
  {const { top, left, right } = $derived(rectOf(bars[index]))}
  <div class={['tag', kind, { crowded: isCrowded && index === own }]} data-index={index} style:--x={share((left + right) / 2)} style:--y={share(SIDE - top)} style:--at={share(left)}>
    <strong>{names[index]}</strong> {fact(index)}
  </div>
{/snippet}

<div
  class={['bars', { gliding: isGliding, slow: isSlow }]}
  bind:this={plot}
  bind:clientWidth={width}
  bind:clientHeight={height}
  role="slider"
  tabindex="0"
  aria-label="Countries, from left to right"
  aria-valuemin={1}
  aria-valuemax={bars.length}
  aria-valuenow={position}
  aria-valuetext={`${names[spoken]}, ${fact(spoken)}`}
  onpointerdown={readAt}
  onpointermove={readAt}
  onpointercancel={() => read(-1)}
  onpointerleave={({ pointerType }) => pointerType !== 'touch' && read(-1)}
  onfocus={() => {
    hasKeyboard = plot.matches(':focus-visible');
    read(spoken);
  }}
  onblur={() => {
    hasKeyboard = false;
    read(-1);
  }}
  {onkeydown}
>
  <svg bind:this={svg} viewBox={`0 0 ${SIDE} ${SIDE}`} preserveAspectRatio="none" aria-hidden="true">
    {#each bars as bar, i (data.codes[i])}
      <rect
        class={{ active: i === active }}
        x={-TILE / 2}
        y={-TILE / 2}
        width={TILE}
        height={TILE}
        fill={paints[i].fill}
        style:transform={placed(bar)}
        style:--at={share(rectOf(bar).left)}
      />
    {/each}
    <!-- A bar is a hair's breadth on a phone, so the reader's is a line that is as wide on every screen. -->
    <path
      bind:this={line}
      class="reader"
      d={`M0 ${-TILE / 2}V${TILE / 2}`}
      stroke={palette.selected}
      style:transform={placed({ ...bars[own], scaleX: 1 })}
      style:--at={share(rectOf(bars[own]).left)}
    />
  </svg>
  <div bind:this={tags} aria-hidden="true">
    {@render tag(own, 'own')}
    {#if active >= 0 && active !== own}{@render tag(active, 'pointed')}{/if}
  </div>
</div>
<p class="names">
  {#each skyline.groups as { name, left, right } (name)}
    <span class="group" style:--left={share(left)} style:--right={share(SIDE - right)}>{name}</span>
  {:else}
    <span>Fewest doors</span>
    <span>Most doors</span>
  {/each}
</p>

<style>
  .bars {
    --move: 1000ms;
    --wave: 250ms;
    --easing: cubic-bezier(0.25, 1, 0.5, 1);

    position: relative;
    flex: 1 0 var(--lowest, 5rem);
    border-bottom: 4px solid var(--ink);
    /* A finger reads the bars sideways, scrolls the page up and down, and two fingers still enlarge it. */
    touch-action: pan-y pinch-zoom;
    -webkit-tap-highlight-color: transparent;
  }

  .slow {
    --move: 1900ms;
    --wave: 900ms;
    --easing: cubic-bezier(0.6, 0, 0.2, 1);
  }

  svg {
    display: block;
    position: absolute;
    width: 100%;
    height: 100%;
  }

  /* Saying "none" also ends a move that is under way. */
  :is(rect, path, .own) {
    transition: none;
  }

  /* The wave runs from the left to the right of the picture that arrives. */
  .gliding :is(rect, path, .own) {
    transition: var(--move) var(--easing) calc(var(--at) * var(--wave));
    transition-property: transform, fill, bottom, left, translate;
  }

  path {
    vector-effect: non-scaling-stroke;
    stroke-width: 7px;
  }

  .active {
    fill: var(--ink);
  }

  /* The tag of a bar that reaches the top stands above the plot. On the way to it the pointer is still at the bar. */
  .bars::before {
    position: absolute;
    bottom: 100%;
    width: 100%;
    height: 2.6rem;
    content: '';
  }

  /* A tag leans away from the edge that it is close to, so it never leaves the screen. */
  .tag {
    position: absolute;
    bottom: calc(var(--y) * 100%);
    left: calc(var(--x) * 100%);
    width: max-content;
    max-width: min(100%, 27rem);
    margin-bottom: 0.4rem;
    padding: 0.2rem 0.5rem;
    border-radius: 0.25rem;
    background: var(--ink);
    color: var(--paper);
    font-size: 0.85rem;
    line-height: 1.35;
    text-align: center;
    text-wrap: balance;
    translate: calc(var(--x) * -100%);
    pointer-events: none;
    forced-color-adjust: none;
  }

  .own {
    background: var(--selected);
    color: var(--on-selected);
  }

  .crowded {
    visibility: hidden;
  }

  /* Every picture has the same room for names, so the bars never change their height. */
  .names {
    position: relative;
    display: flex;
    justify-content: space-between;
    height: 1.3em;
    margin: 0.35rem 0 0;
    padding: 0 var(--right-edge) 0 var(--left-edge);
    font-size: 0.75rem;
    font-weight: 700;
    line-height: 1.3;
  }

  /* A name has the width of its group. */
  .group {
    position: absolute;
    left: max(var(--left) * 100%, var(--left-edge));
    right: max(var(--right) * 100%, var(--right-edge));
    text-wrap: balance;
  }

  @media (max-width: 40rem) {
    /* The narrow groups need two lines. The limit on the letters is for browsers that show text larger. */
    .names {
      height: 2.6em;
      font-size: max(11px, min(0.75rem, 3.7vw));
    }
  }

  @media (max-width: 52rem) {
    path {
      stroke-width: 5px;
    }
  }

  @media (forced-colors: active) {
    .active {
      fill: CanvasText;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .gliding :is(rect, path, .own) {
      transition: none;
    }
  }
</style>
