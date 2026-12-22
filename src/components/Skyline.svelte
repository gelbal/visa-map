<!--
ABOUTME: Every passport as a bar, from the fewest open doors to the most, with the reader's in orange.
ABOUTME: Stands under the title and stretches to any width. The ranking later in the story says the same in full.
-->
<script lang="ts">
  import { palette } from '../colour/palette.ts';
  import { doorColour } from '../colour/paint.ts';
  import type { Iso3 } from '../data/contract.ts';
  import type { Dataset } from '../data/dataset.ts';
  import { LATEST } from '../scene/scene.ts';

  let { data, reader }: { data: Dataset; reader: Iso3 } = $props();

  const bars = $derived(
    data.codes.map((iso3) => ({ iso3, doors: data.openDoors(LATEST, iso3) })).sort((a, b) => a.doors - b.doors),
  );
  const most = $derived(bars.at(-1)!.doors);
  const own = $derived(bars.findIndex(({ iso3 }) => iso3 === reader));
  const GAP = 0.14;
</script>

<svg viewBox={`0 0 ${bars.length} ${most}`} preserveAspectRatio="none" aria-hidden="true">
  {#each bars as { iso3, doors }, i (iso3)}
    <rect x={i} y={most - doors} width={1 - GAP} height={doors} fill={doorColour(doors)} />
  {/each}
  <!-- A bar is a hair's breadth on a phone, so the reader's is a line that is as wide on every screen. -->
  <path class="reader" d={`M${own + 0.5} ${most}V${most - bars[own].doors}`} stroke={palette.selected} />
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  path {
    vector-effect: non-scaling-stroke;
    stroke-width: 7px;
  }

  @media (max-width: 52rem) {
    path {
      stroke-width: 5px;
    }
  }
</style>
