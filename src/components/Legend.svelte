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
    {#if content.title}<li class="title">{content.title}</li>{/if}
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
    gap: 0.1rem 1.1rem;
  }

  ul li {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  .title {
    font-weight: 700;
  }

  .scale {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.1rem 0.9rem;
    padding-bottom: 1.2rem;
  }

  .scale ol {
    max-width: 100%;
  }

  .scale li {
    position: relative;
    width: 3.4rem;
    height: 1.1rem;
  }

  .scale li span {
    position: absolute;
    top: 1.25rem;
    left: 0;
    line-height: 1;
  }

  /* The colours are what a legend is for, so they stay in a high-contrast theme. */
  .swatch,
  .scale li {
    forced-color-adjust: none;
  }

  .swatch {
    width: 1rem;
    height: 1rem;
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
      width: 2.6rem;
      height: 0.9rem;
    }

    .scale li span {
      top: 1.05rem;
    }
  }

  @media (max-height: 24rem) {
    .swatch {
      width: 0.75rem;
      height: 0.75rem;
    }
  }
</style>
