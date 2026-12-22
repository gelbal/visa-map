<!--
ABOUTME: The words of the story, one section per step. Each section id has a scene in src/scene/steps.ts.
ABOUTME: Rendered into the HTML at build time, so it reads without JavaScript. Numbers come from the data by id.
-->
<script lang="ts">
  import type { GroupChanges, Iso3 } from '../data/contract.ts';
  import { capitalised, nameInText } from '../data/country-names.ts';
  import type { Site } from '../data/load.ts';
  import {
    changeSentence, closedDoors, dateNote, doorsBetweenGroups, exampleSentences, groupSentence, inWords, listOf, moveSentence,
    rankSentence, refusal, relationSentences, RUNS_ELSEWHERE, spreadInWords, tradeWords, welcomeSentence,
  } from '../data/sentences.ts';
  import { inFull, StoryFacts } from '../data/story-facts.ts';
  import { keptDoors } from '../scene/examples.ts';
  import { FIRST_YEAR, LATEST } from '../scene/scene.ts';
  import { GROUP_OF_2014 } from '../scene/steps.ts';

  let { site, reader, isChosen }: { site: Site; reader: Iso3; isChosen: boolean } = $props();

  const data = $derived(site.data);
  const facts = $derived(new StoryFacts(site));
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
  const trade = $derived(tradeWords(reader, data));
  const partsOfTheWorld = $derived(new Set(GROUP_OF_2014.map((iso3) => data.country(iso3).subregion)).size);
  const [partsThen, partsNow] = $derived([FIRST_YEAR, LATEST].map((snapshot) => data.split(snapshot, GROUP_OF_2014)));
  const { moved, changes } = $derived(facts.detail<GroupChanges>('groups-then-and-now'));
  const ukraine = $derived(changes.find(({ id }) => moved.find(({ iso3 }) => iso3 === 'UKR')!.drivenBy.includes(id))!);
</script>

<section id="choose" data-step>
  <h2>Your passport decides where you need permission first</h2>
  <p>
    The word visa is usually traced to a Latin phrase for “a paper that has been seen”. This page compares the rules for
    {facts.number('passport-count')} passports. {dateNote(LATEST, data, facts)}
  </p>
  <p>
    The darker the green, the more doors a passport opens.
    {#if isChosen}Yours is orange, here and in every picture that follows.{:else}The orange one is {name}, until you choose another.{/if}
  </p>
</section>

<section id="your-doors" data-step>
  <h2>{capitalised(name)}: {own.out} open doors</h2>
  <p>
    Green places let you in with your passport, with a visa issued when you arrive, or after a short online registration.
    We call these open doors. Hatched places want an e-visa first. Grey places want a full visa.
    {refusal(reader, data)}
  </p>
</section>

<section id="your-queues" data-step>
  <h2>{closedDoors(reader, data)}</h2>
  <p>
    Every country now stands with the others that have the same rule for a passport from {name}. The number beside each rule
    is the number of places.
  </p>
</section>

<section id="afghanistan-map" data-step>
  <h2>{trade.headline}</h2>
  <p>{trade.colours}</p>
  <p>{trade.places}</p>
</section>

<section id="afghanistan-tiles" data-step>
  <h2>Give every country the same space, and they appear</h2>
  <p>
    Each country is now one tile, roughly where it is on the map. The same doors are dark green, and {trade.smallest} gets as much
    room as Russia.
  </p>
  <p class="phone-only">Open to both passports: {listOf(keptDoors(reader, data), data)}.</p>
  <p>From here on, one country is always one mark of its own. The orange one is {isChosen ? 'yours' : name}.</p>
</section>

<section id="passports-ranked" data-step>
  <h2>One passport opens {facts.number('bottom-passport')} doors, another {facts.number('top-passport')}</h2>
  <p>
    Each bar is a passport, and its height is the number of doors it opens. In our count, Afghanistan has the fewest
    and {named(facts.first('top-passport').iso3)} the most. The passport in the middle opens {facts.number('median-passport')}.
  </p>
  <p>{rankSentence(name, reader, site.passports)}</p>
  <p>The count describes agreements between governments. It is no measure of the people who carry the passport.</p>
</section>

<section id="people-ranked" data-step>
  <h2>Most people live in a country whose passport opens fewer doors than the middle one</h2>
  <p>
    The same bars are now as wide as each country’s population. Line up passports, and the middle one opens
    {facts.number('median-passport')} doors. Line up people, and the person in the middle lives in a country whose passport opens
    {facts.number('typical-person-passport')}.
  </p>
  <p>
    {facts.percent('people-below-median-passport')} of the world’s people live in countries below the middle passport. India,
    China, Pakistan and Nigeria are all among them. Many hold no passport at all, and some hold two.
  </p>
</section>

<section id="both-directions" data-step>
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
  <h2>A door can open one way</h2>
  {#each exampleSentences(reader, data) as sentence (sentence)}<p>{sentence}</p>{/each}
</section>

<section id="one-way" data-step>
  <h2>{facts.percent('one-way-pairs')} of country pairs let people through in one direction only</h2>
  <p>{relationSentences(name, own).join(' ')}</p>
</section>

<section id="groups" data-step>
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

<section id="every-rule" data-step>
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
  <h2>{groupsHeadline}</h2>
  <p>The same groups, coloured by how each country’s door stands to {name}.</p>
  <p>{groupsText}</p>
</section>

<section id="over-time" data-step>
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
</section>

<section id="scattered-group" data-step>
  <h2>With better data, the scattered group of 2014 stands in {inWords(partsThen.length)} groups</h2>
  <p>
    In 2014 this project found eleven countries in {inWords(partsOfTheWorld)} parts of the world and called them a group:
    {listOf(GROUP_OF_2014, data)}. The data behind it was incomplete, so we rebuilt the rules of that August from dated changes. On
    those rules, {spreadInWords(partsThen)}.
  </p>
  <p>
    Other countries stood apart in 2014. The six Gulf states were a group of their own, and so were India, Nepal and Bhutan.
    <a href="#groups-of-2014">How we counted</a> has the detail.
  </p>
</section>

<section id="groups-since-2014" data-step>
  <h2>Our method puts nearly one country in four in a different place today</h2>
  <p>
    Each country has moved to its group of today and kept its colour of 2014. The six Gulf states and China have joined the group
    Asia and Russia. Five Pacific states and Timor-Leste have joined Europe and the Americas. {moveSentence(name, reader, data, facts)}
  </p>
  <p>
    One decision can tip the balance. Ukraine now sits between two groups. Take back the European visa exemption of
    {inFull(ukraine.effective)}, and our method puts it with Asia and Russia, where it was in 2014.
  </p>
  <p>
    Doors close too. Of the scattered eleven, {spreadInWords(partsNow)} today. Only one pair among them was open both ways in 2014 and
    is not any more: Montenegro and Türkiye. Montenegro began to ask Turkish citizens for a visa on {facts.changedOn('montenegro-ends-exemptions')}, to match European Union policy. Türkiye did the same to
    Montenegrins on {facts.changedOn('turkiye-requires-visa-from-montenegro')}.
  </p>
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

  /* Says what a small picture has no room for. */
  .phone-only {
    display: none;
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
    #afghanistan-map {
      scroll-margin-top: 44svh;
    }

    h2 {
      font-size: 1.6rem;
    }

    p {
      font-size: 1.05rem;
    }

    .phone-only {
      display: block;
    }
  }
</style>
