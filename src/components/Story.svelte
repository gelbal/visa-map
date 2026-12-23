<!--
ABOUTME: The words of the story, one section per step. Each section id has a scene in src/scene/steps.ts.
ABOUTME: Rendered into the HTML at build time, so it reads without JavaScript. Numbers come from the data by id.
-->
<script lang="ts">
  import type { Iso3 } from '../data/contract.ts';
  import { capitalised, nameInText } from '../data/country-names.ts';
  import { peopleOf } from '../data/facts.ts';
  import type { Site } from '../data/load.ts';
  import {
    closedDoors, doorsBetweenGroups, exampleSentences, flippedSentence, groupSentence, inWords, listOf, neighbourSentence, rankSentence,
    refusal, relationSentences, RUNS_ELSEWHERE, schengenSentence, tradeWords, welcomeSentence, yearsSentences,
  } from '../data/sentences.ts';
  import { READER } from '../data/slots.ts';
  import { monthOf, StoryFacts } from '../data/story-facts.ts';
  import { LATEST } from '../scene/scene.ts';
  import type { SceneStore } from '../scene/store.svelte.ts';
  import CountryPanel from './CountryPanel.svelte';
  import Sentence from './Sentence.svelte';

  let { site, store }: { site: Site; store: SceneStore } = $props();

  const id = $props.id();
  const panels = { reader: `${id}-reader`, other: `${id}-other` };
  const data = $derived(site.data);
  const facts = $derived(new StoryFacts(site));
  const reader = $derived(store.passport);
  const named = (iso3: Iso3) => nameInText(data.country(iso3));
  const own = $derived(facts.passport(reader));
  const [groupsHeadline, groupsText] = $derived(doorsBetweenGroups(named(reader), reader, data));

  interface Balance {
    iso3: Iso3;
    out: number;
    in: number;
  }
  const opensMost = $derived(facts.first<Balance>('opens-many-admits-few'));
  const asOf = $derived(monthOf(data.snapshot(LATEST).date));
  const favoursByChance = $derived(facts.detail<{ chance: number }>('one-way-favours-more-doors').chance);
  const manyDoors = $derived(facts.detail<{ moreThan: number; passports: number; withSchengen: number; without: Iso3[] }>('many-doors-with-schengen'));
  const schengenHalves = $derived(facts.detail<{ halfway: { withSchengen: number; without: number } }>('schengen-doors').halfway);
  const beyondSchengen = $derived(facts.detail<{ withSchengen: number; without: number }>('gap-beyond-schengen'));
  const { flipped, countries: countriesThere } = $derived(
    facts.detail<{ flipped: { iso3: Iso3; letIn: number; keptOut: number }[]; countries: number }>('flipped-hosts'),
  );
  const elsewhere = $derived(facts.detail<{ flipped: Iso3[]; countries: number }>('flipped-hosts-elsewhere'));
  const trade = $derived(tradeWords(reader, store.other, data));
</script>

<!-- Every step has one sentence about the reader's country. The country in it can be changed there, and its colour is the key to the picture. -->
{#snippet about(text: string)}
  <Sentence {text} reader={data.country(reader)} other={data.country(store.other)} {panels} />
{/snippet}

<section id="choose" data-step>
  <h2>Your passport decides where you need permission first</h2>
  <p>
    The darker the green, the more doors a passport opens.
    {@render about(`The orange one is ${READER}, here and in every picture that follows.`)}
  </p>
  <p>
    The word visa is usually traced to a Latin phrase for “a paper that has been seen”. This page compares the rules for
    {facts.number('passport-count')} passports, as they stood in {asOf}.
  </p>
</section>

<section id="your-doors" data-step>
  <h2>{own.out} places let you in without a visa arranged first</h2>
  <p>
    {@render about(`A passport from ${READER} opens the green doors: places that ask for no visa, issue one when you arrive, or want only a short online registration.`)}
    Hatched places want an e-visa first, and grey ones a full visa. {refusal(reader, data)}
  </p>
</section>

<section id="your-queues" data-step>
  <h2>{closedDoors(reader, data)}</h2>
  <p>
    {@render about(`Every country now stands with the others that have the same rule for a passport from ${READER}.`)}
    The number beside each rule is the number of places.
  </p>
</section>

<section id="two-passports" data-step>
  <h2>{trade.headline}</h2>
  {#each trade.text as paragraph, i (i)}<p>{@render about(paragraph)}</p>{/each}
</section>

<section id="passports-ranked" data-step>
  <h2>One passport opens {facts.number('bottom-passport')} doors, another {facts.number('top-passport')}</h2>
  <p>
    Each bar is a passport, and its height is the number of doors it opens.
    {@render about(rankSentence(READER, reader, site.passports))}
  </p>
  <p>
    Afghanistan has the fewest and {named(facts.first('top-passport').iso3)} the most. Half of all passports open
    {facts.number('median-passport')} doors or fewer.
  </p>
  <p>The count describes agreements between governments. It is no measure of the people who carry the passport.</p>
</section>

<section id="people-ranked" data-step>
  <h2>Half of the world’s people live in countries whose passports open {facts.number('typical-person-passport')} doors or fewer</h2>
  <p>
    The same bars are now as wide as each country’s population.
    {@render about(`The orange one marks ${READER}, home to ${peopleOf(data.country(reader).population)}.`)}
  </p>
  <p>
    Count countries, and the halfway mark is {facts.number('median-passport')} doors. Count people, and it is
    {facts.number('typical-person-passport')} doors. India, China, Pakistan and Nigeria are all below the countries’ halfway mark, and so
    are {facts.percent('people-below-median-passport')} of the world’s people. Many people hold no passport at all, and some hold two.
  </p>
</section>

<section id="schengen" data-step>
  <h2>The Schengen area opens {facts.number('schengen-doors')} doors to a passport, or none</h2>
  <p>
    Each bar is one passport again. The Schengen area is {facts.number('schengen-doors')} European countries that share one list of who
    needs a visa. Green passports get into all of them without one, and grey passports into none.
  </p>
  <p>{@render about(schengenSentence(reader, data))}</p>
  <p>
    Of the {manyDoors.passports} passports that open more than {manyDoors.moreThan} doors, {manyDoors.withSchengen} are green. The
    exceptions are {listOf(manyDoors.without, data)}.
  </p>
  <p>
    The gap is wider than these {facts.number('schengen-doors')} doors. Half of the green passports open {schengenHalves.withSchengen} or
    fewer, and half of the grey ones {schengenHalves.without} or fewer. Leave the {facts.number('schengen-doors')} out, and it is still
    {beyondSchengen.withSchengen} against {beyondSchengen.without}.
  </p>
</section>

<section id="ranking-flips" data-step>
  <h2>In most of West and Central Africa, the ranking flips</h2>
  <p>
    The same bars, now green if Togo lets the passport in. That is every other African passport, and none from elsewhere. Half of the green
    ones open {flipped[0].letIn} doors or fewer, and half of the grey ones {flipped[0].keptOut} or fewer.
  </p>
  <p>
    Togo is the clearest case. In {flipped.length} of the {countriesThere} countries in West and Central Africa, the passports let in usually
    open fewer doors than the others. In the rest of the world that is true in {elsewhere.flipped.length} of {elsewhere.countries}.
    Exceptions in the region include Senegal, Cabo Verde and Angola.
  </p>
  <p>
    {@render about(flippedSentence(reader, flipped.map(({ iso3 }) => iso3), data))} Of the
    {facts.detail<{ passports: number }>('flipped-hosts-closed-to-top').passports} passports with the most doors,
    {facts.number('flipped-hosts-closed-to-top')} open none.
  </p>
  <p>
    Across the {flipped.length}, {facts.percent('flipped-hosts-african')} of the open doors are for African passports. An e-visa does not
    count as an open door here, and {facts.number('flipped-hosts-with-e-visa')} of the {flipped.length} offer one to most of the passports
    they do not let in.
  </p>
</section>

<section id="both-directions" data-step>
  <h2>Letting everyone in does not mean being let in everywhere</h2>
  <p>
    Now count both ways. Further right, a passport opens more doors. Higher up, the country lets in more passports.
    {@render about(welcomeSentence(READER, own))}
  </p>
  <p>On the dashed line the two are equal. Marks that would cover each other stand a few doors apart.</p>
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
</section>

<section id="two-doors" data-step>
  <h2>A door can open one way</h2>
  {#each exampleSentences(reader, data) as sentence, i (i)}<p>{@render about(sentence)}</p>{/each}
</section>

<section id="one-way" data-step>
  <h2>{facts.percent('one-way-pairs')} of country pairs let people through in one direction only</h2>
  <p>{@render about(relationSentences(READER, own).join(' '))}</p>
</section>

<section id="groups" data-step>
  <h2>Two-way doors tie countries into {inWords(facts.number('group-count'))} large groups</h2>
  <p>
    To find groups, visas on arrival are set aside. Here two countries are linked only if each lets the other’s citizens in without a
    visa, or with a short online registration. A computer then looks for sets of countries with many links to each other.
  </p>
  <p>
    {@render about(groupSentence(READER, reader, data))} A group is named after the part of the world where more than half of its members
    are. The others can be anywhere: {reader === 'USA' ? 'Japan' : 'the United States'} is in the Europe group.
  </p>
  <p>
    Now count visas on arrival again. Of the pairs inside a group with an open door, {facts.percent('one-way-share-inside')} are open one way only. Keep the groups and every
    country’s number of doors, deal the doors out at random, and it would be {facts.percent('one-way-share-inside-chance')}. Part of
    that gap is built in, because the groups are made from two-way doors.
  </p>
  <p>
    {capitalised(inWords(facts.number('ungrouped-count')))} countries have no two-way door without a visa and belong to no group. Dashed
    tiles sit between groups: in at least {RUNS_ELSEWHERE} of ten runs of the method they landed elsewhere.
  </p>
</section>

<section id="groups-on-the-map" data-step>
  <h2>The groups mostly follow the map, with exceptions</h2>
  <p>
    The computer knew nothing about places, only who lets whom in. Still, {facts.percent('groups-on-the-map')} of the countries in a
    group are in the one that is most common in their part of the world, as the United Nations divides it.
    {@render about(neighbourSentence(READER, reader, data))}
  </p>
  <p>
    Others stand apart from their neighbours. Israel is in the Europe group. Singapore and Bangladesh are in the Africa and Caribbean
    group. Egypt is in the Asia group.
  </p>
  <p>
    Some regions are divided. In Eastern Asia, Japan is in the Europe group and China in the Asia one. In South America, Brazil and Peru
    are in the Asia group, and most others in the Europe one. Those two are close calls: they change groups when the settings of the
    method change a little.
  </p>
</section>

<section id="every-rule" data-step>
  <h2>Open doors mostly go both ways inside a group, and one way between groups</h2>
  <p>
    Every rule at once, with every open door. Each row is a passport and each column a place it wants
    to enter, both in the order of the groups. {@render about(`The orange row and column are ${READER}.`)}
    The strips along the edges carry the group colours. The figures are the share of rules in a block that open a door.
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
  <h2>{groupsHeadline}</h2>
  <p>{@render about(`The same groups, coloured by how each country’s door stands to ${READER}.`)}</p>
  <p>{groupsText}</p>
</section>

<section id="over-time" data-step>
  <h2>The rules move in both directions</h2>
  <p>
    Each line is a passport and ends at the mark of its country. It counts the places the passport enters without a visa, or with
    only an online registration: the one count that means the same in every year since 2018.
  </p>
  {#each yearsSentences(reader, data) as sentence, i (i)}<p>{@render about(sentence)}</p>{/each}
  <p>The dip is the pandemic. In January 2021 it kept {facts.percent('pandemic-closure')} of all doors shut.</p>
  <p>
    Doors still close. Montenegro began to ask Turkish citizens for a visa on {facts.changedOn('montenegro-ends-exemptions')}, to match
    European Union policy. Türkiye did the same to Montenegrins on {facts.changedOn('turkiye-requires-visa-from-montenegro')}.
  </p>
</section>

<CountryPanel
  id={panels.reader}
  countries={data.countries}
  value={reader}
  label="A passport from"
  tone="reader"
  onpick={(iso3) => store.choosePassport(iso3)}
/>
<CountryPanel
  id={panels.other}
  countries={data.countries.filter(({ iso3 }) => iso3 !== reader)}
  value={store.other}
  label="In comparison, a passport from"
  kind="other passport"
  tone="other"
  onpick={(iso3) => store.compareWith(iso3)}
/>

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

  @media (max-width: 52rem) and (orientation: portrait), (max-width: 30rem) {
    section {
      scroll-margin-top: 57svh;
      justify-content: start;
      min-height: 92svh;
      padding: 1rem 0 3rem;
    }

    /* The map is lower than the other pictures, so its words can start higher: see Stage.svelte. */
    @media (min-height: 28rem) {
      #choose,
      #your-doors,
      #two-passports,
      #groups-on-the-map {
        scroll-margin-top: 44svh;
      }
    }

    h2 {
      font-size: 1.6rem;
    }

    p {
      font-size: 1.05rem;
    }
  }

  /* Each picture is seen in full before its words pass over it: see App.svelte. */
  @media (max-width: 30rem) and (max-height: 17rem) {
    section {
      scroll-margin-top: -65svh;
      margin: 0 -1rem;
      padding: 131svh 1rem 1rem;
      background: linear-gradient(transparent 130svh, var(--paper) 130svh);
    }

    section > * {
      pointer-events: auto;
    }
  }
</style>
