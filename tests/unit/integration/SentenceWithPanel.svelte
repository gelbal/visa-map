<!--
ABOUTME: A sentence together with the panel that changes its country, as the story puts them on a page.
ABOUTME: Exists for tests/unit/integration/country-in-text.test.ts.
-->
<script lang="ts">
  import CountryPanel from '../../../src/components/CountryPanel.svelte';
  import Sentence from '../../../src/components/Sentence.svelte';
  import type { Country, Iso3 } from '../../../src/data/contract.ts';

  let { countries, iso3, text, onpick }: { countries: Country[]; iso3: Iso3; text: string; onpick: (iso3: Iso3 | null) => void } = $props();

  const id = $props.id();
</script>

<p><Sentence {text} reader={countries.find((country) => country.iso3 === iso3)!} panels={{ reader: id }} /></p>
<CountryPanel {id} label="Passport from" {countries} value={iso3} tone="reader" {onpick} />
