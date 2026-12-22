<!--
ABOUTME: The words of the story, one section per step. Each section id has a scene in src/scene/steps.ts.
ABOUTME: Rendered into the HTML at build time, so it reads without JavaScript. Numbers come from the data by id.
-->
<script lang="ts">
  import type { Iso3 } from '../data/contract.ts';
  import { capitalised, nameInText } from '../data/country-names.ts';
  import type { Site } from '../data/load.ts';
  import {
    changeSentence, closedDoors, dateNote, doorsBetweenGroups, exampleSentences, groupSentence, inWords, neighbourSentence,
    rankSentence, refusal, relationSentences, RUNS_ELSEWHERE, tradeWords, welcomeSentence,
  } from '../data/sentences.ts';
  import { StoryFacts } from '../data/story-facts.ts';
  import { LATEST } from '../scene/scene.ts';
  import type { SceneStore } from '../scene/store.svelte.ts';
  import PassportPicker from './PassportPicker.svelte';
  import ReaderMark from './ReaderMark.svelte';

  let { site, store }: { site: Site; store: SceneStore } = $props();

  const data = $derived(site.data);
  const facts = $derived(new StoryFacts(site));
  const reader = $derived(store.passport);
  const named = (iso3: Iso3) => nameInText(data.country(iso3));
  const name = $derived(named(reader));
  const own = $derived(facts.passport(reader));
  const [groupsHeadline, groupsText] = $derived(doorsBetweenGroups(name, reader, data));

  interface Balance {
    iso3: Iso3;
    out: number;
    in: number;
  }
  const opensMost = $derived(facts.first<Balance>('opens-many-admits-few'));
  const climber = $derived(facts.first<{ iso3: Iso3 }>('biggest-climber').iso3);
  const faller = $derived(facts.first<{ iso3: Iso3 }>('biggest-faller').iso3);
  const favoursByChance = $derived(facts.detail<{ chance: number }>('one-way-favours-more-doors').chance);
  const trade = $derived(tradeWords(reader, store.other, data));
</script>

{#snippet mark()}
  <ReaderMark
    countries={data.countries}
    reader={store.reader}
    following={data.country(reader)}
    onpick={(iso3) => store.choosePassport(iso3)}
  />
{/snippet}

<section id="choose" data-step>
  {@render mark()}
  <h2>Your passport decides where you need permission first</h2>
  <p>
    The word visa is usually traced to a Latin phrase for “a paper that has been seen”. This page compares the rules for
    {facts.number('passport-count')} passports. {dateNote(LATEST, data, facts)}
  </p>
  <p>
    The darker the green, the more doors a passport opens.
    {#if store.reader}Yours is orange, here and in every picture that follows.{:else}The orange one is {name}, until you choose another.{/if}
  </p>
</section>

<section id="your-doors" data-step>
  {@render mark()}
  <h2>{own.out} places let you in without a visa arranged first</h2>
  <p>
    They are green on the map. Some ask for no visa at all, some issue one when you arrive, and some want a short online
    registration. We call all of these open doors. Hatched places want an e-visa first. Grey places want a full visa.
    {refusal(reader, data)}
  </p>
</section>

<section id="your-queues" data-step>
  {@render mark()}
  <h2>{closedDoors(reader, data)}</h2>
  <p>
    Every country now stands with the others that have the same rule for a passport from {name}. The number beside each rule
    is the number of places.
  </p>
</section>

<section id="two-passports" data-step>
  {@render mark()}
  <h2>{trade.headline}</h2>
  <div class="other" data-needs-script>
    <PassportPicker
      countries={data.countries.filter(({ iso3 }) => iso3 !== reader)}
      value={store.compared === reader ? null : store.compared}
      placeholder={data.country(store.other).name}
      label="Compare with"
      onpick={(iso3) => store.compareWith(iso3)}
    />
  </div>
  {#each trade.text as paragraph (paragraph)}<p>{paragraph}</p>{/each}
</section>

<section id="passports-ranked" data-step>
  {@render mark()}
  <h2>One passport opens {facts.number('bottom-passport')} doors, another {facts.number('top-passport')}</h2>
  <p>
    Each bar is a passport, and its height is the number of doors it opens. In our count, Afghanistan has the fewest
    and {named(facts.first('top-passport').iso3)} the most. Half of all passports open {facts.number('median-passport')} doors or fewer.
  </p>
  <p>{rankSentence(name, reader, site.passports)}</p>
  <p>The count describes agreements between governments. It is no measure of the people who carry the passport.</p>
</section>

<section id="people-ranked" data-step>
  {@render mark()}
  <h2>Half of the world’s people live in countries whose passports open {facts.number('typical-person-passport')} doors or fewer</h2>
  <p>
    The same bars are now as wide as each country’s population. Count countries, and the halfway mark is
    {facts.number('median-passport')} doors. Count people, and it is {facts.number('typical-person-passport')}.
  </p>
  <p>
    {facts.percent('people-below-median-passport')} of the world’s people live in countries whose passports open fewer than
    {facts.number('median-passport')} doors. India, China, Pakistan and Nigeria are all among them. Many people hold no passport at
    all, and some hold two.
  </p>
</section>

<section id="both-directions" data-step>
  {@render mark()}
  <h2>Letting everyone in does not mean being let in everywhere</h2>
  <p>
    Now count both ways. Further right, a passport opens more doors. Higher up, the country lets in more passports. On the dashed
    line the two are equal. Marks that would cover each other stand a few doors apart.
  </p>
  <p>
    {capitalised(inWords(facts.number('most-open-destination-tie')))} places let in everyone. Burundi is one, and its own passport opens {facts.passport('BDI').out} doors.
    Others open more: Tuvalu and Samoa let in everyone too, and their passports open {facts.passport('TUV').out} and
    {facts.passport('WSM').out}. Kenya counts as open too, although most visitors must
    register online before they fly.
  </p>
  <p>
    At the other end, a passport from {named(opensMost.iso3)} opens {opensMost.out} doors, and the country lets in {opensMost.in}
    passports. Afghanistan, North Korea and Turkmenistan let in none.
  </p>
  <p>{welcomeSentence(name, own)}</p>
</section>

<section id="two-doors" data-step>
  {@render mark()}
  <h2>A door can open one way</h2>
  {#each exampleSentences(reader, data) as sentence (sentence)}<p>{sentence}</p>{/each}
</section>

<section id="one-way" data-step>
  {@render mark()}
  <h2>{facts.percent('one-way-pairs')} of country pairs let people through in one direction only</h2>
  <p>{relationSentences(name, own).join(' ')}</p>
</section>

<section id="groups" data-step>
  {@render mark()}
  <h2>Two-way doors tie countries into {inWords(facts.number('group-count'))} large groups</h2>
  <p>
    To find groups, we set aside visas on arrival. Here two countries are linked only if each lets the other’s citizens in without a
    visa, or with a short online registration. A computer then looks for sets of countries with many links to each other.
  </p>
  <p>
    Of the pairs inside a group with an open door, {facts.percent('one-way-share-inside')} are open one way only. Keep the groups and every
    country’s number of doors, deal the doors out at random, and it would be {facts.percent('one-way-share-inside-chance')}. Part of
    that gap is built in, because the groups are made from two-way doors.
  </p>
  <p>{groupSentence(name, reader, data)}</p>
  <p>
    The names are ours and say where most members are. {capitalised(inWords(facts.number('ungrouped-count')))} countries have no two-way door without a
    visa and belong to no group. Dashed tiles sit between groups: in at least {RUNS_ELSEWHERE} of ten runs of the method they landed
    elsewhere.
  </p>
</section>

<section id="groups-on-the-map" data-step>
  {@render mark()}
  <h2>The groups mostly follow the map, with exceptions</h2>
  <p>
    The computer knew nothing about places, only who lets whom in. Still, {facts.percent('groups-on-the-map')} of the countries in a
    group are in the one that is most common in their part of the world, as the United Nations divides it. {neighbourSentence(name, reader, data)}
  </p>
  <p>
    Others are grouped with countries from elsewhere: Israel with Europe and the Americas, Singapore and Bangladesh with Eastern and
    southern Africa and the Caribbean, Egypt with Asia and Russia.
  </p>
  <p>
    Some regions are divided. In Eastern Asia, Japan is grouped with Europe and the Americas, and China with Asia and Russia. In South
    America, Brazil and Peru are grouped with Asia and Russia, and most others with Europe and the Americas. Those two are close calls:
    they change groups when the settings of the method change a little.
  </p>
</section>

<section id="every-rule" data-step>
  {@render mark()}
  <h2>Open doors mostly go both ways inside a group, and one way between groups</h2>
  <p>
    Every rule at once, with visas on arrival counted as open doors again. Each row is a passport and each column a place it wants
    to enter, both in the order of the groups. The strips along the edges carry the group colours. The figures are the share of
    rules in a block that open a door.
  </p>
  <p>
    Take the pairs of countries with at least one open door. Inside a group, {facts.percent('one-way-share-inside')} of them are
    one-way. Between groups, {facts.percent('one-way-share-between')} are. With the same doors dealt out at random, that would be
    {facts.percent('one-way-share-between-chance')}.
  </p>
  <p>
    Across all countries, leaving out ties, a one-way door opens for the passport with more open doors
    {facts.percent('one-way-favours-more-doors')} of the time. Much of that comes from the number of doors alone: dealt out at random,
    it would be {Math.round(favoursByChance)}%.
  </p>
  <p>The data shows these patterns. It does not show why each rule was made.</p>
</section>

<section id="between-groups" data-step>
  {@render mark()}
  <h2>{groupsHeadline}</h2>
  <p>The same groups, coloured by how each country’s door stands to {name}.</p>
  <p>{groupsText}</p>
</section>

<section id="over-time" data-step>
  {@render mark()}
  <h2>The rules move in both directions</h2>
  <p>
    Each line is a passport and ends at the mark of its country. It counts the places the passport enters without a visa, or with
    only an online registration: the one count that means the same in every year since 2018.
  </p>
  <p>
    {changeSentence(named(climber), facts.passport(climber).noVisa)} That is the largest gain.
    {changeSentence(named(faller), facts.passport(faller).noVisa)} That is the largest loss, and one of only
    {inWords(facts.number('passports-that-lost'))}.
    {#if reader !== climber && reader !== faller}{changeSentence(name, own.noVisa)}{/if}
  </p>
  <p>The dip is the pandemic. In January 2021 it kept {facts.percent('pandemic-closure')} of all doors shut.</p>
  <p>
    Doors still close. Montenegro began to ask Turkish citizens for a visa on {facts.changedOn('montenegro-ends-exemptions')}, to match
    European Union policy. Türkiye did the same to Montenegrins on {facts.changedOn('turkiye-requires-visa-from-montenegro')}.
  </p>
  <p data-needs-script>Point at a line, or tap it, to see whose it is.</p>
</section>

<style>
  section {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 100svh;
    padding: 4rem 0;
  }

  h2 {
    margin: 0 0 1rem;
    font-size: 1.95rem;
    font-weight: 800;
    line-height: 1.12;
    letter-spacing: -0.015em;
    text-wrap: balance;
  }

  p {
    margin: 0 0 0.9rem;
    font-size: 1.1rem;
    line-height: 1.5;
    text-wrap: pretty;
  }

  /* The label stands above the field, so a long name fits and the list stays inside the column. */
  .other {
    --field-width: 100%;

    margin: 0 0 1rem;
    font-size: 1.1rem;
    font-weight: 700;
  }

  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem) {
    section {
      scroll-margin-top: 57svh;
      justify-content: start;
      min-height: 92svh;
      padding: 1rem 0 3rem;
    }

    /* The map is lower than the other pictures, so its words can start higher. */
    #choose,
    #your-doors,
    #two-passports,
    #groups-on-the-map {
      scroll-margin-top: 44svh;
    }

    h2 {
      font-size: 1.6rem;
    }

    p {
      font-size: 1.05rem;
    }
  }
</style>
