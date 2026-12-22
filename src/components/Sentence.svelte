<!--
ABOUTME: One sentence or more in which the reader can change the countries. Goes inside a paragraph.
ABOUTME: src/data/slots.ts says where in the text a country stands.
-->
<script lang="ts">
  import { partsOf, type SlotCountries, type Who } from '../data/slots.ts';
  import CountryInText from './CountryInText.svelte';

  interface Props extends SlotCountries {
    text: string;
    /** The ids of the panels that change each country. */
    panels: Partial<Record<Who, string>>;
  }

  let { text, reader, other, panels }: Props = $props();

  const parts = $derived(partsOf(text, { reader, other }));
</script>

<!-- A country keeps its button, and the focus on it, when the next name brings a "The" that starts the sentence. -->
{#each parts as part, i (typeof part === 'string' ? i : part.who)}{#if typeof part === 'string'}{part}{:else}<CountryInText
      name={part.country.name}
      tone={part.who}
      panel={panels[part.who]!}
    />{/if}{/each}
