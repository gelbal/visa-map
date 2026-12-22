<!--
ABOUTME: Paints the 39,601 cells of every passport against every destination on one canvas.
ABOUTME: Works at one pixel per cell first, then stretches block by block, so painting takes a few milliseconds.
-->
<script lang="ts">
  import { palette } from '../colour/palette.ts';
  import type { Dataset } from '../data/dataset.ts';
  import type { MatrixPlan } from '../layout/matrix.ts';

  interface Props {
    plan: MatrixPlan;
    data: Dataset;
    snapshot: string;
    /** Colour of each country's group, in the order of the grid, for the marks above the columns. */
    groupColours: string[];
    width: number;
    height: number;
  }

  let { plan, data, snapshot, groupColours, width, height }: Props = $props();

  const EDGE = 7;
  let canvas: HTMLCanvasElement;

  const cells = $derived(paintCells(plan.order, snapshot));

  $effect(() => {
    const density = window.devicePixelRatio;
    canvas.width = width * density;
    canvas.height = height * density;
    const context = canvas.getContext('2d')!;
    context.scale(density, density);
    context.imageSmoothingEnabled = false;

    const { blocks, starts, cell, left, top, order } = plan;
    for (const row of blocks) {
      for (const column of blocks) {
        context.drawImage(
          cells, column.first, row.first, column.count, row.count,
          left + starts[column.first], top + starts[row.first], column.count * cell, row.count * cell,
        );
      }
    }
    order.forEach((_, i) => {
      context.fillStyle = groupColours[i];
      context.fillRect(left + starts[i], top - EDGE - 3, cell, EDGE);
    });
  });

  function paintCells(order: string[], date: string): OffscreenCanvas {
    const image = new ImageData(order.length, order.length);
    const colours = Object.fromEntries(Object.entries(palette.relation).map(([relation, hex]) => [relation, channels(hex)]));
    order.forEach((passport, row) => {
      order.forEach((destination, column) => {
        const relation = data.relation(date, passport, destination) ?? 'unknown';
        image.data.set(colours[relation], (row * order.length + column) * 4);
      });
    });
    const picture = new OffscreenCanvas(order.length, order.length);
    picture.getContext('2d')!.putImageData(image, 0, 0);
    return picture;
  }

  function channels(hex: string): number[] {
    return [...[1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)), 255];
  }
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
</style>
