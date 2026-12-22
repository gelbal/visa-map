<!--
ABOUTME: The notes after the story: how things were counted, what is missing, contested places, sources and licences.
ABOUTME: Numbers and sources come from the data files, so the notes cannot drift away from them.
-->
<script lang="ts">
  import type { Iso3 } from '../data/contract.ts';
  import { nameInText } from '../data/country-names.ts';
  import type { Site } from '../data/load.ts';
  import { dateNote, inWords, RUNS_IN_GROUP } from '../data/sentences.ts';
  import { inFull, StoryFacts } from '../data/story-facts.ts';
  import { LATEST } from '../scene/scene.ts';

  let { site }: { site: Site } = $props();

  const data = $derived(site.data);
  const facts = $derived(new StoryFacts(site));
  const named = (iso3: Iso3) => nameInText(data.country(iso3));
  const variants = $derived(facts.detail<{ variants: { groupSizes: number[] }[] }>('group-robustness').variants.map(({ groupSizes }) => groupSizes.length));
  const rules = $derived(facts.detail<{ corridors: number }>('corrected-corridors').corridors.toLocaleString('en'));
  const byDate = $derived(site.corrections.toSorted((a, b) => b.effective.localeCompare(a.effective)));
  const sources = $derived([
    ...new Map(data.meta.snapshots.map((snapshot) => [snapshot.source, snapshot])).values(),
  ]);
</script>

<footer>
  <div class="columns">
    <section>
      <h2>About this project</h2>
      <p>
        This is a <a href="https://fgelbal.com">Fırat Gelbal</a> project: a piece of visual journalism about what public data can show of
        who lets whom in. It covers short visits on an ordinary passport, not work, study or settling.
      </p>
      <p>
        It grew out of <a href="legacy/2014/index.html">a preliminary study from 2014</a>, which first looked for groups of countries in
        their visa rules. This study asks that question again, with newer data and a method that we tested. The code and the text are
        <a href="https://github.com/gelbal/visa-map">on GitHub</a> under the MIT licence.
      </p>
    </section>

    <section>
      <h2>How we counted</h2>
      <p>
        A door is open if you can travel without getting a visa first: with no visa, with one issued at the border, or after a short
        online registration. An e-visa does not count, because it can be refused before you travel. Other rankings count other places.
        The <a href="https://www.henleyglobal.com/passport-index/about">Henley ranking</a> has 227 of them and puts Singapore first, not
        {named(facts.first('top-passport').iso3)}.
      </p>
      <p>
        For the groups, two countries are linked if each lets the other’s citizens in with no visa or only an online registration. A
        standard method, called Louvain, looks for sets of countries with more links among themselves than chance would produce. We ran
        it {facts.number('method-runs')} times and kept the best-scoring run. Countries that landed in their group in fewer than
        {RUNS_IN_GROUP} runs out of ten are marked as standing between groups.
      </p>
      <p>
        The number of groups depends on the settings: {inWords(variants.length)} combinations gave between {inWords(Math.min(...variants))}
        and {inWords(Math.max(...variants))}. In every one, at least {facts.atLeast('group-robustness')} of the open pairs between groups
        were one-way. We also dealt the doors out at random, but kept the groups, and for every country the number of doors its passport
        opens and the number of passports it lets in. The two-way doors inside groups go far beyond that. The one-way doors between groups
        do not: much of that pattern appears as soon as some passports open more doors than others.
      </p>
      <p>
        <a href="https://github.com/gelbal/visa-map/blob/master/docs/methodology.md">The full method</a> lists every check we made.
      </p>
    </section>

    <section>
      <h2>What the data misses</h2>
      <p>
        {dateNote(LATEST, data, facts)} The corrections are a small part of all {rules} rules. Changes that nobody reported, or that we could not confirm
        from a source, are missing. Sources disagree about Djibouti, which may be less open than shown.
      </p>
      <details>
        <summary>The {byDate.length} rule changes we added, with their sources</summary>
        <ul class="changes">
          {#each byDate as { id, destination, passports, effective, reason, sourceTitle, sourceUrl } (id)}
            <li>
              <strong>{data.country(destination).name}</strong>, {inFull(effective)}, for
              {passports.length === 1 ? named(passports[0]) : `${inWords(passports.length)} passports`}. {reason}
              <a href={sourceUrl}>{sourceTitle}</a>
            </li>
          {/each}
        </ul>
      </details>
    </section>

    <section>
      <h2>Contested places</h2>
      <p>
        A place has a row if it issues its own passport and our source lists it. That is why Kosovo, Palestine, Taiwan, Hong Kong and
        Macao are here. It says nothing about their legal status. We say “countries” for short.
      </p>
      <p>
        Dashed lines mark Crimea, Western Sahara, the Golan Heights and Kashmir as disputed, and take no position on where a border
        should be. Following United Nations maps, Crimea is drawn with Ukraine, and Western Sahara is shown whole and without data. The
        Golan Heights are coloured with Israel, which controls them; the United Nations regards them as occupied Syrian land.
      </p>
      <p>
        Northern Cyprus and Somaliland are drawn with Cyprus and Somalia, although the rules on the ground can differ. Our source counts
        Palestine as open to most passports, although Israel controls the crossings into the West Bank.
      </p>
    </section>

    <section>
      <h2>Sources and licences</h2>
      <ul>
        {#each sources as { source, sourceUrl, license } (source)}
          <li><a href={sourceUrl}>{source}</a>, {license} licence</li>
        {/each}
        <li>Population from the <a href="https://data.worldbank.org/indicator/SP.POP.TOTL">World Bank</a>, CC BY 4.0</li>
        <li>Map shapes from <a href="https://www.naturalearthdata.com/">Natural Earth</a>, public domain, by way of world-atlas (ISC) and visionscarto-world-atlas</li>
        <li>Typeface <a href="https://overpassfont.org/">Overpass</a>, SIL Open Font Licence</li>
      </ul>
    </section>
  </div>
  <p><a class="again" href="#top">Back to the top</a></p>
</footer>

<style>
  footer {
    position: relative;
    z-index: 5;
    padding: 4rem clamp(1rem, 3.5vw, 3.25rem) 5rem;
    border-top: 4px solid var(--ink);
    background: var(--paper);
  }

  .again {
    display: inline-block;
    margin-top: 1.5rem;
    font-size: 1.1rem;
    font-weight: 700;
    line-height: 2.75rem;
  }

  .columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr));
    gap: 2.5rem 4rem;
    max-width: 78rem;
  }

  h2 {
    margin: 0 0 0.75rem;
    font-size: 1.5rem;
    font-weight: 800;
    line-height: 1.15;
  }

  p {
    max-width: 65ch;
    margin: 0 0 0.9rem;
  }

  ul {
    margin: 0 0 0.9rem;
    padding-left: 1.1rem;
  }

  li {
    margin-bottom: 0.35rem;
  }

  summary {
    min-height: 2.75rem;
    font-weight: 700;
    line-height: 2.75rem;
    cursor: pointer;
  }

  .changes {
    max-height: 24rem;
    overflow-y: auto;
    font-size: 0.9rem;
    line-height: 1.4;
  }
</style>
