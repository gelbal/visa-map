# Story brief

What the 2014 project set out to do, how well it did it, and the story the remake should tell. Web sources were checked on 21 December 2026.

**Status: research record.** This was written before the data was corrected and audited, against the 17 February 2026 file. Its working values, draft copy and requests are kept as they were, except where the thesis was corrected. For the story as built see `storyboard.md`, and for current numbers and limits see `methodology.md`.

Two kinds of number appear here:

- **Placeholders** such as `{one-way-pairs}` are the only form a statistic may take in page copy. They are filled from `public/data/findings.json`.
- **Working values** appear in the evidence and notes, never in the draft copy. They come from my own run of the pipeline against the 17 February 2026 snapshot. Do not type them into the page.

## 1. In one page

**Thesis.** Countries fall into a few large groups whose members mostly open doors to each other both ways. Between groups an open door is usually one-way, and it usually opens for the passport that already opens more doors.

**Fallback.** If the groups prove too weak to show, drop them and tell the pair-level story: more than a third of country pairs let people through in one direction only, and the passport with more open doors is usually the one let in.

**The reader's path.** Choose a passport, see its doors, see what the map hides, compare it with others, turn the direction around, separate one-way from two-way doors, watch the two-way doors form groups, see the one-way doors run between them, then see how the rules have moved since 2014. The explorer opens with the reader's passport still selected.

**What stays from 2014.** The title idea, one persistent picture, plain claims as headings, Afghanistan as the lesson in what a map hides, and communities as the reason the project exists.

**Three things to settle before launch**

1. The map draws Crimea as part of Russia and leaves out Gaza, and the snapshot has known lags (sections 6 and 7).
2. Every beat needs at least one finding that does not exist yet, and beats 6 to 9 cannot be built without them (section 5).
3. Nothing measured in 2014 can be compared with 2026 as a trend (section 7).

## 2. What the author was trying to do in 2014

**Stated goal.** The final title was "Communities by Visa Relations". The idea is that visa waivers are a network, and that a network shows groupings a ranking cannot.

**How it came together** (git history, 3 to 7 August 2014). The first commit was headed "Paper that has been seen", a literal reading of the Latin usually given as the origin of "visa". Steps 1 to 4 already had their copy. The community steps held placeholder text. The new title and all the copy for steps 5 to 7 were committed on the last night, five minutes before the final commit. The community data was there from the start, so the main idea was present on day one and was written up last. That explains most of what follows.

**Goals I infer**

1. Show that passports differ enormously in where they lead.
2. Make a dry matrix explorable by anyone, starting from their own country.
3. Show that countries cluster by mutual visa relations, and invite the reader to wonder why.

### What it got right, and we keep

- A guided path followed by free exploration, in one view.
- One picture throughout. Countries keep their identity as the colouring changes.
- Headings that state a claim ("Most Powerful Passports") above short text.
- Candour about the medium: it tells the reader that almost none of Afghanistan's destinations are visible on the map.
- Country search, a selected-passport view, and tooltips that name the direction of travel.
- A real network idea, which most passport graphics still lack.

### What fell short

| Issue | Evidence |
|---|---|
| The payoff has no beat of its own | Step 7 runs the same code as step 5. The scattered "pink" group is described but never highlighted |
| No explanation of what a community is | The reader is never told that a link needs both directions, or how groups were found |
| One-way doors are never mentioned | In the 2014 file they outnumber mutual ones: 7,026 pairs against 4,782 |
| A highlight erases itself | In step 2 the top passports fade back after about 1.5 seconds because of a scheduled repaint |
| A colour bug changes the story | The community scale is off by one, so Egypt and Jordan are painted the grey meant for "no group" |
| A cause without evidence | The Middle East copy links its separate communities to conflict. Nothing in the data measures conflict |

### Claims in the 2014 copy, checked against its own data

| Claim | Finding |
|---|---|
| 232 countries | 232 rows, but they include territories such as Guam and Aruba, and two labels are duplicated |
| Afghanistan has 14 destinations | 13. Every count includes the country itself. It is also tied with Iraq and Somalia |
| The most powerful passports, "more than 138", are European Union countries | The class is 138 or more: 13 of the 28 EU members of the time, plus Switzerland and New Zealand. Croatia had 108 |
| Germany, Italy, the UK, Spain and Sweden are nearly alike | Holds. They share 137 of 142 destinations |
| China is below average | Understated. China had 18, near the bottom |
| Four communities in the Middle East | Five groups with more than one member there, six with Cyprus. Iraq, Yemen and Palestine had none |
| Pink: Turkey, Bolivia, Chile, Thailand, Bosnia, Serbia, Macedonia | Incomplete. Israel, Albania, Montenegro and the Philippines are also in it |

**The pink group was fragile.** Only 53% of its pairs were mutual. The 2014 file is also thin on who admits whom: it shows the Philippines admitting 2 passports and Thailand 5, although the Philippines has had a broad waiver for decades. Running today's method on the 2014 file does not recover the group. Overall the rerun agrees well with the published groups (0.89), so the method was sound and this one group was partly an artefact.

## 3. The thesis, tested

| Test | Would falsify the thesis | Working value | Result |
|---|---|---|---|
| Are the groups real? | Modularity no higher than in a shuffled network with the same number of links per country | 0.22, against at most 0.07 in 20 shuffles | Holds, though 0.22 is modest |
| Are they stable from run to run? | Stability below about 0.8 | 0.91 | Holds |
| Do they only repeat continents? | Near-perfect overlap with world regions | Adjusted Rand 0.36 | Holds. Geography matters and does not explain it all |
| Are open doors more often one-way between groups? | One-way share between groups no higher than inside | 71% between, 24% inside, of pairs with any opening | Holds |
| Does the one-way door favour one side? | Direction near 50% | 86% favour the Europe and Americas group when it meets another | **Explained by totals.** 84% after shuffling, so not a property of the group |
| Does that depend on settings? | Direction collapses at other resolutions | 79% to 87% across seven settings; 95% if visas on arrival count as links | Holds |

**Be honest about circularity.** Groups are built from mutual links, so finding more mutual links inside them is partly true by construction. The direction of the one-way doors is not built in by the method, but it follows from each country's totals: shuffling the rules while keeping those totals gives nearly the same direction (84% against 87%). The part that shuffling cannot reproduce is the two-way doors inside groups, so the thesis rests on that. See `storyboard.md`.

**What is soft.** The number of groups depends on a setting: 3 at one end, more than 6 at the other. Eight members sit between groups (confidence below 0.7): Colombia, Serbia, Ukraine, Brunei, the Dominican Republic, Macao, Malaysia, Somalia. The Gulf states form a separate group in some years and not in others. Say "a few large groups" in prose and let `{group-count}` carry the number.

**What to avoid as a headline.** "The world is opening up." The share of routes needing no visa rose from 30.9% to 34.6% between 2018 and 2026, but 17 destinations that changed category almost wholesale account for about half of that. Without them it goes from 30.9% to 32.7%. Some of those changes look like relabelling by the source. A clearer recent change is paperwork moving online: since 2023, routes needing a full visa fell from 38.0% to 30.8% while e-visas rose from 13.9% to 20.9%.

## 4. The story

Nine beats, then the explorer. "Step" gives the existing id in `src/scene/steps.ts` where there is one.

**Choosing a passport.** Ask at the start and keep the choice to the end. A reader who only scrolls follows Türkiye. The reason is in the data: Türkiye is near the middle of the ranking and has a large share of all four relationships (open both ways, only out, only in, closed), so every beat has something to show. Germany, the current default, has no country that it admits without being admitted back, so beats 6 and 8 would be half empty. State the default on screen with a control to change it.

**Colour conflict to fix.** Orange is reserved for the reader's passport. The current `afghanistan` step sets the scene's passport to Afghanistan, which would paint it orange. It needs a label or outline, with the reader's own tile still orange.

### Beat 1. Choose

- **Question:** What is this, and where am I in it?
- **Step:** new, `choose`. Map, coloured by `openness`.
- **Visual:** the full map with the picker. Choosing a country marks it orange.
- **Data:** `countries.json`, `{top-passport}`, `{bottom-passport}`.
- **Leads on:** the reader wants to see their own doors.

> **Who lets whom in**
>
> The word visa is usually traced to a Latin phrase for "a paper that has been seen". Your passport decides where you need one before you travel. This page compares the rules for {passport-count} passports, as recorded on 17 February 2026.
>
> Choose your passport to follow it through the story. If you just scroll, we follow Türkiye, which is near the middle of the ranking.

### Beat 2. Your doors

- **Question:** Where can I go without a visa arranged in advance?
- **Step:** `access`, then `queues`.
- **Visual:** the map recolours from every passport's total to this passport's rules, then countries sort into labelled queues by rule. This is where the reader learns the categories.
- **Data:** `matrices.json`; per-passport counts, `{reader.out}`.
- **Leads on:** some doors in the queues were not visible on the map.

> **{reader.name}: {reader.out} open doors**
>
> Green places let you in with your passport, with a visa issued when you arrive, or after a short online registration. We call these open doors. Hatched places want an e-visa first. Grey places want a full visa.
>
> These are entry rules for short visits. They do not cover work, study or settling.

### Beat 3. What the map hides

- **Question:** Can I trust the map?
- **Step:** `afghanistan`, moved up to follow beat 2.
- **Visual:** start on the map with Afghanistan's open doors lit, then every country becomes a tile of equal size. The small states appear. The layout stays in tiles from here to the end.
- **Data:** `{bottom-passport}`; new `{bottom-passport-small-places}`.
- **Leads on:** with equal tiles, passports can be compared fairly.

> **Many of Afghanistan's open doors are hard to find on a map**
>
> An Afghan passport opens {bottom-passport} doors, the fewest here. Of those places, {bottom-passport-small-places} have fewer than 1.5 million people. Look for Tuvalu, Palau or Dominica on the map.
>
> From here on, every country is a tile of the same size. The orange tile is yours.

The working value is 12 of 21. Some of the twelve, such as Djibouti, can be found on a large map, so the headline says "many".

### Beat 4. The range

- **Question:** Is my passport typical?
- **Step:** `tiles`, moved here.
- **Visual:** tiles recolour by `openness`. Labels mark the top, bottom and middle passports and the reader's. No motion beyond the recolour.
- **Data:** `{top-passport}`, `{bottom-passport}`, `{median-passport}`, `{typical-person-passport}`; new `{people-below-median-passport}`.
- **Leads on:** so far we have counted where people can go. Next, who gets in.

> **Most people hold a passport that opens fewer doors than the middle one**
>
> Line up the passports and the count runs from {bottom-passport} to {top-passport}, with {median-passport} in the middle. Line up people instead, and the person in the middle has {typical-person-passport}. India, China, Pakistan and Nigeria are all in the lower half.
>
> The count describes agreements between governments. It is no measure of the people who carry the passport.

### Beat 5. The other direction

- **Question:** Who is let in here?
- **Step:** new, `welcome`. Tiles, coloured by `welcome`.
- **Visual:** the same tiles recolour by how many passports each country admits. The change from beat 4 is the point, so nothing else moves.
- **Data:** `{most-open-destination}` with its ranking, `{most-closed-destination}`; new `{most-open-destination-tie}`.
- **Leads on:** if the two directions differ, some doors must be one-way.

> **Countries that admit everyone often have few open doors themselves**
>
> Now count the other way: how many passports does each country accept without a visa in advance? {most-open-destination-tie} places accept all of them. Burundi is one. Its own citizens have {burundi.out} open doors.
>
> Afghanistan, North Korea and Turkmenistan accept none. Kenya counts as open here, although most visitors must register online before they fly.

### Beat 6. One-way doors

- **Question:** When I can go there, can they come here?
- **Step:** new, `one-way`. Needs a relation colouring and a `by-relation` layout.
- **Visual:** first only two pairs are lit, with their names: Türkiye and Japan, Türkiye and Germany. Then the reader's tiles sort into four labelled blocks: open both ways, open to you, open to them, closed.
- **Data:** `{one-way-pairs}`; per-passport `{reader.both}`, `{reader.onlyOut}`, `{reader.onlyIn}`, `{reader.neither}`.
- **Leads on:** keep the two-way doors and see who they connect.

> **{one-way-pairs}% of country pairs let people through in one direction only**
>
> Türkiye and Japan admit each other's citizens. That door opens both ways. Germans can enter Türkiye with a passport, but Turkish citizens need a visa for Germany. That door is one-way.
>
> For your passport, {reader.both} doors open both ways. {reader.onlyOut} open to you and not to them. {reader.onlyIn} open to them and not to you.

### Beat 7. The groups (the payoff)

- **Question:** Who has two-way doors with whom?
- **Step:** `communities` and `groups`, merged. `by-community`, coloured by `community`.
- **Visual:** a few named countries show the rule for a link. Then all tiles move into their groups, with a text label on each. Members with confidence below 0.7 sit at the edge with a marker. No network drawing of thousands of lines.
- **Data:** `communities.json` (`groups`, `confidence`, `ungrouped`); new `{group-count}`, `{ungrouped-count}`.
- **Leads on:** the one-way doors are still unaccounted for.

> **Two-way doors tie countries into {group-count} large groups**
>
> Here we link two countries only if each lets the other's citizens in without a visa. A computer then looks for sets of countries that have more links with each other than chance would produce.
>
> It finds {group-count} groups. The names are ours and say where most members are. Your passport, {reader.name}, is in {reader.group}. {ungrouped-count} countries have no two-way link and belong to none. Marked countries sit between groups and could go either way.

If the reader's country has no group, replace the sentence: "Your passport, {reader.name}, has no two-way link in this data, so it is in no group."

### Beat 8. Between the groups

- **Question:** What happens where groups meet?
- **Step:** new, `between-groups`. Same layout as beat 7.
- **Visual:** tiles stay in their groups and recolour by the reader's relations from beat 6. For Türkiye, almost all the "open to them, not to you" tiles light up inside one group.
- **Data:** new `{one-way-share-inside}`, `{one-way-share-between}`, `{one-way-share-inside-chance}`, `{one-way-favours-more-doors}`; working values are in section 3.
- **Leads on:** this is a snapshot, and rules change.

> **Between groups, an open door is usually one-way**
>
> Take every pair of countries with at least one open door. Inside a group, {one-way-share-inside}% of those pairs are one-way. Between groups, {one-way-share-between}% are.
>
> When a door opens one way, it opens for the passport that has more open doors {one-way-favours-more-doors}% of the time. The data shows this pattern. It does not show why each rule was made.

### Beat 9. The rules keep moving

- **Question:** Has it always been like this?
- **Step:** new, `since-2014`. `by-community`, with the eleven countries of the 2014 group in `spotlight`.
- **Visual:** the eleven light up where they sit today, then a short dated list appears beside them. Events after 17 February 2026 are labelled "after our data" and change no tile.
- **Data:** `communities.json`; new `{scattered-group-2014}`; per-passport series from 2018 for Kosovo and Vanuatu; section 6 for dates.
- **Leads on:** the explorer, with the reader's own history.

> **The rules change, in both directions**
>
> In 2014 this project found a scattered group of eleven: Albania, Bolivia, Bosnia and Herzegovina, Chile, Israel, Montenegro, North Macedonia, the Philippines, Serbia, Thailand and Türkiye. With today's rules and a new method they fall into {scattered-group-2014} different groups.
>
> Since 2018, the number of places Kosovo's citizens can enter without a visa has gone from {kosovo.first} to {kosovo.latest}. For Vanuatu it fell from {vanuatu.first} to {vanuatu.latest}.
>
> After our data was collected, Montenegro began requiring visas from Turkish citizens on 1 November 2026, saying it was matching European Union policy. On 27 November, Türkiye suspended its own waiver for Montenegrins.

**Optional, for the author to write or leave out.** A line on why he made this in 2014, or what it is like to look for his own passport in it. The page works without it, and nobody else should draft it.

### The explorer

It opens on beat 9's picture with the reader's passport, with every control visible.

- **Compare two passports:** doors both have, and doors only one has. The strongest addition, and it extends step 3 of 2014.
- **Out or in:** the same country seen as a passport and as a destination.
- **Any pair:** both rules in words, with their history since 2018.
- **Year:** limited to the snapshots each measure can support (section 7).
- **Starting points** as one-tap presets: the Middle East across the groups, small states, countries in no group, the 2020 border closures.
- **A link** that restores the passport, view and year.
- **A way back** to the beat the reader left.

**The Middle East step.** Keep it as an explorer preset. The region is still split: most of it is in the Eurasia group, Israel is in the Europe and the Americas group, Palestine is with southern Africa and the Caribbean, and Syria and Yemen are in none. That is worth seeing. The Gulf group comes and goes between years, and the 2014 explanation cannot be supported, so it is too weak to carry a beat.

## 5. Requests to the other agents

### Findings to add (data engineer)

| Finding | Beat | Note |
|---|---|---|
| Per-passport `out`, `in`, `both`, `onlyOut`, `onlyIn`, `neither` | 2, 5, 6 | For every passport |
| `passport-count` | 1 | |
| `bottom-passport-small-places` | 3 | Population below 1.5 million |
| `people-below-median-passport` | 4 | Share of world population. The headline needs it above 50 |
| `most-open-destination-tie` | 5 | Ten places tie at the top. Never name one as "the most open" |
| `group-count`, `ungrouped-count` | 7 | |
| `one-way-share-inside`, `one-way-share-between` | 8 | Of pairs with at least one open door |
| `one-way-favours-more-doors` | 8 | Of all one-way pairs, those that open for the passport with more open doors |
| `scattered-group-2014` | 9 | Current group of each of the eleven. Two groups today |
| Visa-free series from 2018, per passport | 9, explorer | F and T only |

Add a build check that fails if a headline's claim stops being true, for example `one-way-share-between` falling below 50.

### Scene changes (front-end engineer)

- A `relation` colouring and a `by-relation` layout (beats 6 and 8).
- Default passport `TUR` in place of `DEU`.
- The Afghanistan step without orange.
- Group ids such as `west` and `commonwealth` must never appear on the page. The labels are also imperfect: the "Europe and the Americas" group includes Japan, South Korea, Australia and Samoa, and "Eurasia" includes Brazil and Peru. Show the member list beside the label.

### Techniques to borrow

| Piece | Technique | Use |
|---|---|---|
| [This is a teenager](https://pudding.cool/2024/03/teenagers/), The Pudding, March 2024 | One mark per person survives every regrouping, and one person stays labelled | Tiles keep their identity from beat 3 on, with the reader's always marked |
| [The Real Kevin Bacon](https://pudding.cool/2026/10/kevin-bacon), The Pudding, October 2026 | Teaches a network with a few named links, then drops the lines once it is dense | Beats 6 and 7 |
| [Sizing chaos](https://pudding.cool/2026/02/womens-sizing), The Pudding, February 2026 | One reference stays highlighted while the comparison changes, and the ending keeps it | The reader's passport into the explorer |
| [Where the Earth will become uninhabitable](https://interaktiv.morgenpost.de/klimawandel-hitze-meeresspiegel-wassermangel-stuerme-unbewohnbar/en.html), Berliner Morgenpost, 2022 | Each chapter offers exploration with an explicit exit back to the story | The detour and "back to the story" |

I viewed the first three in a browser. The fourth sits behind a consent wall I did not accept, so that row rests on its visible labels and its [award entry](https://awards.journalists.org/entries/mapping-where-the-earth-will-become-uninhabitable/). The nearest piece on this subject is Datawrapper's [passport power](https://www.datawrapper.de/blog/passport-power) (October 2024), which is a set of maps.

## 6. Timeline

**Source** says how far each entry was checked. *Read*: I read the page. *Cross-checked*: the linked page was seen only as a search extract, and the date also appears on Wikipedia's visa policy page for that country. *Extract*: search extract only, so open the link before publishing.

**In our data** compares the event with the snapshots, which are yearly from January 2018, plus one in November 2020.

| Date | Event | In our data | Source |
|---|---|---|---|
| 6 May 2015 | The UAE and the EU sign a visa waiver, the first with an Arab state | Before the series | [UAE foreign ministry](https://www.mofa.gov.ae/en/MediaHub/News/2019/2015/5/6/060515-visa-E), read |
| 3 Dec 2015, 15 Mar 2016 | Colombia, then Peru, visa-free to the Schengen area | Before the series | Colombia: [European Parliament](https://oeil.europarl.europa.eu/oeil/en/document-summary?id=1402185), cross-checked. Peru: [EU statement](https://www.wired-gov.net/wg/news.nsf/print/EU+signs+visa+waiver+agreement+with+Peru+15032016141000), read |
| 28 Mar and 11 June 2017 | Georgia, then Ukraine, visa-free to Schengen | Before the series | [European Commission](https://home-affairs.ec.europa.eu/policies/international-affairs/engagement-partner-countries/eastern-partnership/visa-liberalisation-moldova-ukraine-georgia-and-armenia_en), read |
| 9 Aug 2017 | Qatar waives visas for 80 nationalities | Before the series | [NPR](https://www.npr.org/sections/thetwo-way/2017/08/09/542433786/qatar-ends-visa-requirements-for-80-nations-calling-itself-most-open-in-region), extract |
| 1 Feb 2019 | Uzbekistan waives visas for 45 more countries | Yes, from 2020 | [The Diplomat](https://thediplomat.com/2019/01/citizens-of-45-more-countries-to-get-visa-free-access-to-uzbekistan), cross-checked |
| 27 Sept 2019 | Saudi Arabia opens tourist visas to 49 countries | Yes, from 2020 | [PBS](https://www.pbs.org/newshour/world/saudi-arabia-unveils-new-tourist-visas), cross-checked |
| 17 Mar 2020 | EU leaders restrict non-essential travel. By 18 May, 75% of destinations worldwide are closed to tourists | Yes, Nov 2020 to 2022 | [European Council](https://www.eeas.europa.eu/delegations/united-states-america/conclusions-president-european-council-following-video-conference-members-european-council-covid-19_und_fr) and [UN Tourism](https://www.untourism.int/news/covid-19-restrictions-on-tourism-travel), read |
| 31 Dec 2020 | UK free movement with the EU ends. Short visits stay visa-free | No change to show | [Institute for Government](https://www.instituteforgovernment.org.uk/explainers/brexit-transition-period), read |
| 12 Sept 2022 | EU suspends its visa facilitation deal with Russia. From November 2025, no multiple-entry visas as a rule | No. A visa was needed before and after | [European Commission](https://commission.europa.eu/topics/eu-solidarity-ukraine/eu-sanctions-against-russia-following-invasion-ukraine/visa-measures_en), read |
| 7 June 2023 | Indonesia suspends a waiver for 159 countries that it had widened in 2016 | Yes | [Tempo](https://en.tempo.co/amp/1739806/indonesia-ends-visa-free-facility-for-159-countries), extract |
| 2 Nov 2023 | Rwanda announces visa-free entry for all Africans | Yes, from 2024 | [Africanews](https://www.africanews.com/2023/11/03/rwanda-announces-visa-free-travel-for-all-africans), cross-checked |
| 1 Dec 2023 | China starts a one-sided waiver with six countries. On 1 Dec 2026 it is extended for 49 to the end of 2028 | Yes, from 2024. The UK and Canada, added 17 Feb 2026, are missing | [Chinese government](https://english.www.gov.cn/news/202311/24/content_WS656067a2c6d0868f4e8e196d.html) and [China Daily](https://www.chinadailyhk.com/article/643524), read |
| 1 Jan 2024 | Kosovo, visa-free to Schengen | Yes, from 2024 | [EMN Belgium](https://emnbelgium.be/news/citizens-kosovo-are-now-allowed-travel-visa-free-schengen-area), read |
| 1 Jan 2024 | Kenya replaces visas with an online authorisation, then drops it for most Africans in July 2025 | Yes | [Africanews](https://www.africanews.com/2025/07/14/kenya-visa-free-travel-now-available-for-many-african-and-caribbean-countries//): 2024 cross-checked, 2025 extract |
| 29 Feb 2024 | Canada brings back visas for many Mexicans, lifted since 1 Dec 2016 | Yes, from 2025 | [Canadian government](https://www.canada.ca/en/immigration-refugees-citizenship/news/2024/02/updated-travel-information-for-mexican-citizens-coming-to-canada.html), cross-checked |
| 3 Feb 2025 | The EU ends Vanuatu's waiver for good, after a suspension from May 2022 | Yes, closed from 2023 | [Danish immigration service](https://www.nyidanmark.dk/pl-PL/Words-and-concepts/US/Visum/Visa---Reintroduction-of-the-visa-requirement-for-citizens-of-Vanuatu), read. 2022 date: [EU Monitor](https://www.eumonitor.eu/9353000/1/j9vvik7m1c3gyxp/vmk1fttyfpys), extract |
| 1 and 10 Apr 2025 | Namibia, then Brazil, end waivers for countries that do not reciprocate | Yes, in 2026 | Namibia: [VisasNews](https://visasnews.com/en/namibia-now-imposes-visa-requirements-on-33-nationalities/), cross-checked; sources say 31 or 33 countries. Brazil: [EY](https://taxnews.ey.com/news/2025-0857-brazil-reinstates-visa-requirement-for-nationals-of-australia-canada-and-the-united-states), read |
| 9 June 2025, 1 Jan 2026 | US entry bans on 19 countries, then on 39 countries (19 fully) and holders of Palestinian Authority documents | **Partly.** Shows only the 12 full bans of June 2025 | [Federal Register](https://www.govinfo.gov/content/pkg/FR-2025-12-19/html/2025-23570.htm), read |
| 15 Sept and 1 Dec 2025 | China and Russia waive visas for each other. Russia's side now runs to the end of 2027 | Yes | [Interfax](https://interfax.com/newsroom/top-stories/118442/), read for the extension; start dates extract |
| 2 Jan 2026 | Türkiye waives visas for Chinese citizens. Turkish citizens still need one for China | **No.** Still an e-visa in the snapshot | [Turkish Minute](https://turkishminute.com/2026/01/02/turkey-unilaterally-lifts-visa-requirement-for-chinese-tourists/), cross-checked |

**After the snapshot.** These may appear in copy as dated events. They must not change a tile or a count.

| Date | Event | Source |
|---|---|---|
| 25 Feb 2026 | The UK begins refusing boarding to visitors without an online authorisation, for 85 nationalities | [UK government](https://www.gov.uk/government/news/uk-enforces-digital-permission-to-travel), read |
| 6 Mar 2026 | The EU suspends visa-free travel for Georgian diplomatic, service and official passports. Ordinary passports are unaffected | [EUR-Lex](https://eur-lex.europa.eu/eli/reg_impl/2026/496/oj/eng), extract; the suspension is confirmed on the Commission page above |
| 25 May 2026 | Ghana starts a free e-visa for all Africans. Often reported as "visa-free", which it is not | [EY](https://taxnews.ey.com/news/2026-1178-ghana-introduces-e-visa-and-waives-visa-fees-for-african-nationals), read |
| 15 Sept 2026 | Thailand replaces its 60-day exemption with 30-day and 15-day ones | [Tourism Authority of Thailand](https://www.tatnews.org/2026/09/thailand-introduces-new-30-day-and-15-day-visa-exemption-rules/), read |
| 1 and 27 Nov 2026 | Montenegro requires visas from Turkish citizens. Türkiye then suspends its 2008 waiver for Montenegrins | [Türkiye Today, 27 Nov](https://www.turkiyetoday.com/region/turkiye-suspends-visa-free-travel-for-montenegrins-3233301) and [Hürriyet Daily News](https://hurriyetdailynews.com/montenegro-to-impose-visas-on-turkish-citizens-by-nov-1-224908), read. The decree is dated 27 Nov; Wikipedia gives 7 Dec as the start, unconfirmed |

**Pending. Do not present as fact.**

- **ETIAS**, the EU's online authorisation for visa-free visitors, is not running and has no start date ([Which?](https://www.which.co.uk/news/article/etias-visa-waiver-europe-aUyAH7U3Hd2p), August 2026, read).
- **Gulf states and Schengen:** a waiver for five more is under discussion, with no date ([VisasNews](https://visasnews.com/en/schengen-visas-eu-opens-door-to-visa-free-travel-for-five-gulf-countries/), extract).
- **Republic of the Congo** plans to waive visas for Africans from 1 January 2027 ([VisasNews](https://visasnews.com/en/congo-to-waive-visa-requirement-for-african-travelers-in-2027/), read).
- **Türkiye and Schengen:** six of 72 conditions were still open in a 2025 EU paper ([Statewatch](https://www.statewatch.org/media/5148/11680-2025-status-of-eu-tu-rkiye-migration-cooperation.pdf), extract).

## 7. Accuracy risks

### Comparisons over time

| Measure | Can be compared across |
|---|---|
| Open doors (visa-free, on arrival, online registration) | November 2020 onwards. The first snapshots are in the pandemic, so start any trend at 2023 |
| Visa-free plus online registration | January 2018 onwards |
| Anything from 2014 | Nothing later. Its source and definitions were never recorded, and it already missed Moldova's April 2014 waiver |

- "Passports have gained X doors since 2014" is not supportable.
- "The gap has widened since 2020" measures the pandemic lifting.
- Beat 9 compares group membership across a change of both data and method. Say "with today's rules and a new method".

### Claims to avoid

1. **Why a group exists.** History, trade, language and income are all plausible, and none is in the data. The same goes for conflict in the Middle East.
2. **Why a rule changed,** unless a named government gave the reason. Montenegro and Brazil did.
3. **"First".** A physics paper posted in January 2016 found "4+1" groups in mutual visa-free links ([Saeedian and others](https://arxiv.org/abs/1601.06314)). The 2014 project came earlier, but I did not search for older work.
4. **"The most open country".** Ten places tie, and Kenya is among them only because online registration counts as open.
5. **"The most powerful passport" without saying whose count.** Ours puts the UAE first. Henley puts Singapore first.
6. **One-way pairs as a reciprocity rate.** Published research measures reciprocity differently (below).
7. **Worth.** Write that a passport "opens more doors". Avoid "better", "stronger" and "weak" for passports, and any phrase that ranks people.

### The snapshot lags

The file is dated 17 February 2026, but at least three rules in force by then are missing: the US bans of 1 January 2026, Türkiye's waiver for China of 2 January, and China's for the UK and Canada, which began that same day. Two consequences:

- Write "as recorded on 17 February 2026". Avoid "today" and "now" beside a count.
- The data engineer should decide whether to correct these from sources or list them as known gaps in the methodology. Either is fine if it is stated.

### Rules are not the same as travel

Put this beside the first count and in the explorer:

> These are the published rules for short visits on an ordinary passport. Real journeys also depend on fees, refusals, flights and money. Some people hold two passports, or a residence permit that opens other doors. Check with the embassy before you travel.

The gaps are large. A 2021 study found that a visa cost about 60 US dollars on average for people from North Africa and South Asia and about 18 for people from Western Europe ([Recchi and others](https://www.eurekalert.org/news-releases/667665)). About one in seven Schengen applications was refused in 2025, and more than half for some nationalities, but I found that only in secondary sources, so confirm it with Commission data before use.

### Contested places

**Principle to publish:** "A place has a row if it issues its own passport and our source lists it. A row says nothing about its legal status."

| Place | In the data | On the map now | Recommendation |
|---|---|---|---|
| Kosovo, Taiwan, Palestine | Own rows | Drawn separately, but **Gaza is missing**: the source atlas has two shapes for Palestine and the simplified map kept one | Restore Gaza before launch. Use these names, with no flags |
| Hong Kong, Macao | Own rows | Small | Write "places" or "passports", not "countries", when a count includes them |
| **Crimea** | No row | **Drawn as part of Russia** | Fix before launch. The map says it follows ISO 3166, which lists Crimea under Ukraine. [UN General Assembly resolution 68/262](https://en.wikipedia.org/wiki/United_Nations_General_Assembly_Resolution_68/262) also treats it as Ukrainian territory. Show a disputed outline or draw it with Ukraine, and say so |
| **Western Sahara** | No row | Split: a "W. Sahara" shape, with the western part inside Morocco | Draw the whole territory as "no data" with a dashed boundary |
| Northern Cyprus | No row | Merged into Cyprus | Keep, and add a note that rules differ in practice |
| Golan Heights | No row | Drawn as part of Israel | Same treatment as Crimea: disputed outline and a note |
| Kashmir, Somaliland | No row | Inside India and Somalia | Dashed boundary for Kashmir, and a note for both |

One methodology paragraph should list all of these. The map file is `src/geometry/world.topo.json`, built from Natural Earth, which draws the lines of actual control.

## 8. Research that sharpens the story

**How the indexes define "visa-free".** Differences in the count come from definitions.

| Index | Counts as open | Coverage |
|---|---|---|
| [Henley](https://www.henleyglobal.com/passport-index/about) | Visa-free, visa on arrival, online registration. Not e-visas that need approval first | 199 passports, 227 destinations |
| [Passport Index](https://www.passportindex.org/about.php) (Arton) | The same, plus e-visas issued within three days. Search extract only, the page refused access | 199 passports |
| This project | Visa-free, visa on arrival, online registration. No e-visas | 199 passports, 198 destinations each |

**Findings worth using**

1. **One-way doors usually disadvantage the weaker state, and the growth in reciprocity came from regional blocs.** Czaika, de Haas and Villares-Varela studied rules from 1973 to 2013 and found reciprocity steady at 78 to 81%, rising from the mid-1990s mainly inside free-travel regions ([2018, open access](https://pmc.ncbi.nlm.nih.gov/articles/PMC6175134/), read). This supports beats 7 and 8. They count two closed doors as reciprocal, so their rate must not sit beside ours. They also argue against a simple story of a growing divide between North and South, which is another reason to avoid that headline.
2. **Access grew unequally between 1969 and 2010.** Mau and others found that citizens of rich countries gained while African citizens' access stagnated or fell ([2015](https://fguelzau.netlify.com/publication/global-mobility-divide_2015/), abstract only). Useful as context in beat 4.
3. **Fewer people need a traditional visa.** UN Tourism puts it at 77% of the world's population in 2008, 59% in 2018 and 47% in 2023 ([source](https://www.untourism.int/news/un-tourism-reports-openness-is-back-to-pre-pandemic-levels), read). Their measure treats e-visas separately, which fits the move online described in section 3.

## 9. Voice

- Short sentences. One claim per headline, and it must be checkable against a finding.
- "Door" is the one metaphor. Define it in beat 2 and add no others.
- Define a term where it first appears. Avoid "corridor", "modularity", "mutual tie" and "snapshot" on the page.
- Use the country's own current English name: Türkiye, Czechia, North Macedonia, Eswatini, Cabo Verde.
- Allow for every reader's passport. Test beats 2, 6 and 7 with Afghanistan (no group, admits nobody), Germany (nobody "open to them only"), Kenya (nobody "open to you only") and Palestine (admits far more than admit it). A count of zero needs its own sentence.
