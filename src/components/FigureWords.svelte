<!--
ABOUTME: Writes the words around the countries: group names, axis numbers, notes and names with their lines.
ABOUTME: Positions come ready from the layout; this only decides how each kind of text looks.
-->
<svelte:options namespace="svg" />

<script lang="ts">
  import type { Words } from '../layout/drawing.ts';

  let { words }: { words: Words[] } = $props();
</script>

{#each words as { kind, text, count, x, y, size, anchor } (`${text} ${x} ${y}`)}
  <text class={kind} {x} {y} font-size={size} text-anchor={anchor}>
    {count === undefined ? text : `${text} `}<tspan>{count}</tspan>
  </text>
{/each}

<style>
  text {
    fill: var(--ink);
    paint-order: stroke;
    stroke: var(--paper);
    stroke-width: 4px;
    stroke-linejoin: round;
  }

  .group,
  .name,
  .active-name,
  .note {
    font-weight: 700;
  }

  .group tspan {
    font-weight: 400;
  }

  .share {
    font-weight: 800;
    stroke-width: 5px;
  }

  .tick,
  .active-detail {
    fill: var(--quiet-ink);
  }
</style>
