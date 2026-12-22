<!--
ABOUTME: Explains the colours of the current scene, right under the picture.
ABOUTME: What it has to explain is decided in src/colour/legend.ts.
-->
<script lang="ts">
  import type { LegendContent } from '../colour/legend.ts';
  import { doorBands, palette } from '../colour/palette.ts';

  let { content }: { content: LegendContent } = $props();
</script>

{#if content.scaleTitle}
  <div class="scale">
    <span>{content.scaleTitle}</span>
    <ol>
      {#each palette.open as colour, i (colour)}
        <li style:background={colour}><span>{i === 0 ? '0' : doorBands[i - 1]}</span></li>
      {/each}
    </ol>
  </div>
{:else}
  <ul>
    {#each content.entries as { text, colour, hatched, dashed } (text)}
      <li>
        <span
          class={['swatch', { hatched, dashed, unknown: !colour }]}
          style:background-color={colour}
          style:--hatch={palette.access.A}
        ></span>
        {text}
      </li>
    {/each}
  </ul>
{/if}

<style>
  /* The length --rem comes from WorldFigure.svelte, which limits how far a legend grows. */
  ol,
  ul {
    display: flex;
    justify-content: center;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  ul {
    flex-wrap: wrap;
    gap: calc(0.1 * var(--rem)) calc(1.1 * var(--rem));
  }

  ul li {
    display: flex;
    align-items: center;
    gap: calc(0.4 * var(--rem));
  }

  .scale {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: calc(0.1 * var(--rem)) calc(0.9 * var(--rem));
    padding-bottom: calc(1.2 * var(--rem));
  }

  .scale ol {
    max-width: 100%;
  }

  .scale li {
    position: relative;
    width: calc(3.4 * var(--rem));
    height: calc(1.1 * var(--rem));
  }

  .scale li span {
    position: absolute;
    top: calc(1.25 * var(--rem));
    left: 0;
    line-height: 1;
  }

  /* The colours are what a legend is for, so they stay in a high-contrast theme. */
  .swatch,
  .scale li {
    forced-color-adjust: none;
  }

  .swatch {
    width: calc(1 * var(--rem));
    height: calc(1 * var(--rem));
    flex: none;
  }

  .hatched {
    background-image: repeating-linear-gradient(45deg, var(--hatch) 0 1.5px, transparent 1.5px 5px);
  }

  .unknown {
    outline: 1.5px dotted var(--ink);
  }

  .dashed {
    border: 2px dashed var(--ink);
  }

  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem) {
    ul {
      justify-content: start;
    }

    .scale li {
      width: calc(2.6 * var(--rem));
      height: calc(0.9 * var(--rem));
    }

    .scale li span {
      top: calc(1.05 * var(--rem));
    }
  }

  @media (max-height: 24rem) {
    .swatch {
      width: calc(0.75 * var(--rem));
      height: calc(0.75 * var(--rem));
    }
  }
</style>
