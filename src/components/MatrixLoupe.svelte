<!--
ABOUTME: A magnifier for the grid of all rules, because one cell is only a few pixels wide.
ABOUTME: Shows the cells around the current one, with the current one in the middle.
-->
<script lang="ts">
  import { palette } from '../colour/palette.ts';
  import type { Dataset } from '../data/dataset.ts';
  import type { Cell, MatrixPlan } from '../layout/matrix.ts';

  let { plan, data, snapshot, cell }: { plan: MatrixPlan; data: Dataset; snapshot: string; cell: Cell } = $props();

  const REACH = 4;
  const SIZE = 13;
  const span = Array.from({ length: 2 * REACH + 1 }, (_, i) => i - REACH);

  const cells = $derived(
    span.flatMap((down) =>
      span.flatMap((across) => {
        const [passport, destination] = [plan.order[cell.row + down], plan.order[cell.column + across]];
        if (!passport || !destination) return [];
        const relation = data.relation(snapshot, passport, destination) ?? 'unknown';
        return [{ x: (across + REACH) * SIZE, y: (down + REACH) * SIZE, colour: palette.relation[relation] }];
      }),
    ),
  );
</script>

<svg width={span.length * SIZE} height={span.length * SIZE} aria-hidden="true">
  {#each cells as { x, y, colour } (`${x} ${y}`)}
    <rect {x} {y} width={SIZE} height={SIZE} fill={colour} />
  {/each}
  <rect class="current" x={REACH * SIZE} y={REACH * SIZE} width={SIZE} height={SIZE} />
</svg>

<style>
  svg {
    display: block;
    margin-bottom: 0.4rem;
    background: var(--paper);
  }

  rect {
    stroke: var(--paper);
    stroke-width: 1;
  }

  .current {
    fill: none;
    stroke: var(--ink);
    stroke-width: 3;
  }
</style>
