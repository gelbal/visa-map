<!--
ABOUTME: The notes after the story: how things were counted, what is missing, contested places, sources and licences.
ABOUTME: Numbers and sources come from the data files, so the notes cannot drift away from them.
-->
<script lang="ts">
  import { authorLine } from '../author-line.ts';
  import type { GroupChanges, Iso3 } from '../data/contract.ts';
  import { nameInText } from '../data/country-names.ts';
  import type { Site } from '../data/load.ts';
  import { dateNote, inWords, RUNS_IN_GROUP } from '../data/sentences.ts';
  import { inFull, StoryFacts } from '../data/story-facts.ts';
  import { FIRST_YEAR, LATEST } from '../scene/scene.ts';

  let { site }: { site: Site } = $props();

  const data = $derived(site.data);
  const facts = $derived(new StoryFacts(site));
  const named = (iso3: Iso3) => nameInText(data.country(iso3));
  const variants = $derived(facts.detail<{ variants: unknown[] }>('group-robustness').variants.length);
  const rules = $derived(facts.detail<{ corridors: number }>('corrected-corridors').corridors.toLocaleString('en'));
  const rebuilt = $derived(data.snapshot(FIRST_YEAR).reconstructed!);
  const { moved } = $derived(facts.detail<GroupChanges>('groups-then-and-now'));
  const firstCounted = $derived(data.meta.snapshots.find(({ comparable }) => comparable.visaFree)!);
  const byDate = $derived(site.corrections.toSorted((a, b) => b.effective.localeCompare(a.effective)));
  const sources = $derived([
    ...new Map(data.meta.snapshots.filter(({ license }) => license !== 'Undocumented').map((snapshot) => [snapshot.source, snapshot])).values(),
  ]);
</script>

<footer>
  <div class="columns">
    <section>
      <h2>About this project</h2>
      <p>
        This is a piece of visual journalism: it asks what public datasets can show about who lets whom in. It is not travel advice.
      </p>
      <p>
        The rules are for short visits on an ordinary passport. They say nothing about fees, refusals, flights or money, about work,
        study or settling, or about people with two passports or a residence permit elsewhere.
      </p>
      <p>
        It was first drawn in 2014, and <a href="legacy/2014/index.html">that version still runs</a>. In 2026 it was rebuilt with newer
        data and a tested method for finding the groups. Everything is
        <a href="https://github.com/gelbal/visa-map">on GitHub</a>: the code and the text under the MIT licence, and what comes from
        others under the licences below.
      </p>
      {#if authorLine}<p>{authorLine}</p>{/if}
    </section>

    <section>
      <h2>How we counted</h2>
      <p>
        A door is open if you can travel without getting a visa first: without any visa, with one issued at the border, or after a
        short online registration. An e-visa is not an open door, because it can be refused before you travel. In our count
        {named(facts.first('top-passport').iso3)} comes first. Without visas on arrival it would be Singapore. The
        <a href="https://www.henleyglobal.com/passport-index/about">Henley ranking</a> counts almost the same doors, but for 227
        destinations, and puts Singapore first.
      </p>
      <p>
        Two countries are linked if each lets the other’s citizens in without a visa or with only an online registration. A standard
        method, called Louvain, then looks for sets of countries with more links among themselves than chance would produce. It
        depends partly on the order in which it visits the countries, so we ran it {facts.number('method-runs')} times and kept the best-scoring run. Countries that
        landed in their group in fewer than {RUNS_IN_GROUP} runs out of ten are marked as standing between groups.
      </p>
      <p>
        The number of groups depends on the settings. We tried {inWords(variants)} combinations, and in every one at least
        {facts.atLeast('group-robustness')} of the open pairs between groups were one-way.
      </p>
      <p>
        We also dealt the doors out at random, with the same groups and with every country keeping its own number of doors, out and in.
        The two-way doors inside the groups go far beyond that. Between groups the difference is small:
        {facts.percent('one-way-share-between')} of open pairs are one-way, and at random it would be
        {facts.percent('one-way-share-between-chance')}. Much of that pattern appears as soon as some passports have more open doors than
        others.
      </p>
      <p>
        <a href="https://github.com/gelbal/visa-map/blob/master/docs/methodology.md">The full method</a> lists every check we made.
      </p>
      <h3 id="groups-of-2014">The groups of 2014</h3>
      <p>
        Nobody wrote down where the data of the first version came from, and it missed many rules. So we rebuilt who needed a visa on
        {inFull(rebuilt.standsFor)}. We started from the rules of {inFull(rebuilt.baseDate)} and took back {rebuilt.changes} changes, each
        found by comparing Wikipedia’s pages on visa policy as they stood on both dates, or in a dated notice. Where the evidence was
        unclear, the later rule stays.
        <a href="https://github.com/gelbal/visa-map/blob/master/data/changes-2014-2018.json">Every change has its source</a>.
      </p>
      <p>
        Other choices give other groups, so we also read the unclear evidence in other ways and changed the settings of the method.
        Of the {moved.length} countries in a different place, {moved.filter(({ robust }) => robust).length} pass every check. The others are
        close calls, among them Ukraine, the Philippines and Thailand. A change that nobody noted makes 2014 look more like 2018, so there
        may have been more movement than this. The scattered group of the first version does not return in any reading.
      </p>
      <p>
        The groups of 2014 carry the names of today’s. The one we call {data.groupOf(FIRST_YEAR, 'PHL')!.label} also held much of
        Southeast Asia then.
      </p>
    </section>

    <section>
      <h2>What the data misses</h2>
      <p>
        {dateNote(LATEST, data, facts)} The corrections are a small part of all {rules} rules. Changes that nobody reported, or that we could not confirm
        from a source, are missing. Sources disagree about Djibouti, which may be less open than shown.
      </p>
      <p>
        Only one count means the same in every year since {inFull(firstCounted.date)}: places that need no visa, or just an online
        registration. The rebuilt rules of 2014 serve for the groups only.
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
        A place has a row if it issues its own passport and our source lists it. A row says nothing about its legal status. That is why
        Kosovo, Palestine, Taiwan, Hong Kong and Macao are here. We say “countries” for short.
      </p>
      <p>
        Dashed lines mark Crimea, Western Sahara, the Golan Heights and Kashmir as disputed. A line there takes no position on where it
        should be. Two places follow United Nations maps: Crimea is drawn with Ukraine, and Western Sahara is shown whole and without
        data. Northern Cyprus and Somaliland are drawn with Cyprus and Somalia, although the rules on the ground can differ. Our source
        counts Palestine as open to most passports, although Israel controls the crossings into the West Bank.
      </p>
      <p>
        The Golan Heights are coloured with Israel, which controls them; the United Nations regards them as occupied Syrian land. The
        dashes there follow the ceasefire line.
      </p>
    </section>

    <section>
      <h2>Sources and licences</h2>
      <ul>
        {#each sources as { source, sourceUrl, license } (source)}
          <li><a href={sourceUrl}>{source}</a>, {license} licence</li>
        {/each}
        <li>
          Rules of August 2014: facts from the pages on visa policy in <a href="https://en.wikipedia.org/wiki/Category:Visa_policy_by_country">Wikipedia</a>,
          CC BY-SA, and from official notices and news reports
        </li>
        <li>Population from the <a href="https://data.worldbank.org/indicator/SP.POP.TOTL">World Bank</a>, CC BY 4.0</li>
        <li>Map shapes from <a href="https://www.naturalearthdata.com/">Natural Earth</a>, public domain, by way of world-atlas (ISC) and visionscarto-world-atlas</li>
        <li>Typeface <a href="https://overpassfont.org/">Overpass</a>, SIL Open Font Licence</li>
      </ul>
      <p><a href="third-party-licences.txt">Third-party licences and notices</a></p>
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

  h3 {
    margin: 1.5rem 0 0.4rem;
    font-size: 1.1rem;
    font-weight: 800;
    line-height: 1.2;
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
