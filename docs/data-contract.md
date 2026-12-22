# Data contract

The pipeline (`pipeline/`, Python) writes static JSON to `public/data/`. The site (`src/`, TypeScript) only reads it.
Neither side reaches into the other. Change this file first, then both sides.

Country identity is **ISO 3166-1 alpha-3** everywhere (`XKX` for Kosovo). Names are for display only and never used as join keys.

## `meta.json`
`{ generatedAt, latestSnapshot, snapshots: [{ id, date, source, sourceUrl, sourceCommit?, license, comparableWithLatest, comparable: { opensDoor, visaFree }, pandemic, correctedCorridors?, reconstructed?, note }], categories: [{ code, key, label, opensDoor }] }`

- `generatedAt` is the date of the newest data, not of the build, so rebuilding never changes a byte.
- `comparable.opensDoor`: door counts (`F`+`A`+`T`) mean the same thing as in the latest snapshot. `comparableWithLatest` repeats this value.
- `comparable.visaFree`: visa-free and ETA counts (`F`+`T`) mean the same thing as in the latest snapshot. True from 2018 on.
- `pandemic` is true for `2020-11`, `2021` and `2022`, when border closures hide the usual rules. Draw these apart from the others.
- `2026-02` is the last full collection by the source. `2026-12`, the latest, is the same matrix plus the rule changes in `corrections.json`. Only `2026-12` has `correctedCorridors`, the number of corridors changed. Show that number and the date wherever a count is presented as current.
- `2014` is rebuilt, and only it has `reconstructed`: `{ standsFor, base, baseDate, corridors, changes, sources, notCovered }`. It is the January 2018 snapshot with the rule changes in `data/changes-2014-2018.json` taken back. `corridors` is the number of routes changed back, `changes` the number of entries and `sources` the number of different links behind them. In that file `code` is the rule of January 2018 and `effective` the day the visa requirement began or ended. An exemption can therefore be older than the online registration it now needs: Canada exempted Chile in November 2014 and has asked for an eTA since March 2016. Each row of `notCovered` has a `reason` and either a `destination` or a `passport`. An unchanged rule there proves nothing. Use this snapshot for the groups only: both `comparable` values are false, and it must not enter a line over time.
- Door counts per destination jump between years because the source moved whole destinations between visa on arrival and e-visa. Over time, use visa-free and ETA counts. If a door count must be shown over time, use the world total, from 2023 on.
- `categories[].opensDoor` is `true`, `false` or `null`. `null` means "cannot say": never count it as open or closed.

## `countries.json`
Array ordered the same as every matrix row and column: `{ iso3, iso2, numeric, name, region, subregion, population, lon, lat }`.
`lon` and `lat` are a label point on the main territory, which for Kiribati is Tarawa.
`numeric` is a three-digit string (`"004"`) that joins to the feature `id` in `src/geometry/world.topo.json`. It is `null` for Kosovo, which has no ISO number: its feature `id` is `XKX`, the same as its `iso3`. The smallest places have no shape in that file, so draw them at `lon` and `lat`.

## `matrices.json`
`{ order: [iso3...], snapshots: { "<id>": [rowString...] } }`

One string per passport, one character per destination, in `order`. Character codes:

| Code | Key | Meaning | Opens the door without a prior visa? |
|---|---|---|---|
| `F` | visa-free | No visa, no pre-authorisation | yes |
| `A` | visa-on-arrival | Issued at the border | yes |
| `T` | eta | Electronic travel authorisation (ESTA, ETA, eTA) | yes |
| `E` | e-visa | Applied for online, before travel | no |
| `R` | visa-required | Consular visa | no |
| `N` | no-admission | Entry refused or banned | no |
| `C` | pandemic-closure | Border closed by the pandemic, which hides the normal rule. Only in `2020-11` to `2023` | no |
| `V` | on-arrival-or-e-visa | The source filed both under one label. Only in `2014`, `2018`, `2019`, `2020` | `null` |
| `-` | self | Passport equals destination | n/a |
| `?` | unknown | No data. No snapshot has such a route at present | n/a |

## `communities.json`
`{ method, snapshots: { "<id>": { modularity, stability, groups: [{ id, label, members: [iso3...], confidence: { iso3: 0..1 }, makeup: { region: count } }], ungrouped: [iso3...], order: [iso3...] } } }`

- Group `id` is stable across snapshots, so a colour can be tied to it: `west`, `commonwealth`, `eurasia`, `west-africa`, `gulf`, `south-asia`, `sudan-syria`. Not every group exists in every snapshot. Groups are listed largest first, and groups of equal size in the order given here.
- `label` says where at least two thirds of the members are today, and never why the group exists. Earlier snapshots carry the same names so that a group can be followed, and there the two thirds may not hold. In `2014`, 32 of the 64 members of `commonwealth` are in the regions it is named after. Labels do not cover every member, so show the member list or `makeup` (members per UN region, largest first) next to them. Never show a group `id` on the page.
- `order` lists all 199 countries for the matrix view: group by group, largest first, then by open doors, with the ungrouped countries last.
- `modularity` is the score of the split, where 0 is no better than chance. `stability` says how much the runs agree, where 1 is identical.
- `confidence` is the share of runs in which the country landed with most of its group. Below the finding `method-confidence-cutoff`, a country stands between groups. `method-runs` is the number of runs.
- The groups of `2014` come from the rebuilt rules of 7 August 2014 (see `reconstructed` below), found with the same method as every other year. They are not the groups published in 2014.
- `ungrouped` countries have no mutual visa-free tie at all.
- Snapshots hidden behind pandemic closures (`2020-11`, `2021`, `2022`) are absent.

## `passports.json`
`{ snapshot, series: ["2018", ...], passports: { "<iso3>": { rank, rankSharedWith, out, in, both, onlyOut, onlyIn, neither, noVisa: [count...] } } }`

- `out`: destinations this passport opens. `in`: passports this country admits. `rank` is by `out`. Passports with equal counts share a rank, and the next rank is skipped. `rankSharedWith` is how many other passports have the same rank, 0 when none does.
- The four relations describe the other 198 countries: `both` + `onlyOut` = `out`, `both` + `onlyIn` = `in`. Zero is common, so every sentence needs a version for it.
- `noVisa` counts visa-free and ETA destinations, one number per id in `series`. Three of those snapshots are flagged `pandemic` in `meta.json`.

## `corrections.json`
`[{ id, destination, passports: [iso3...], code, effective, sourceTitle, sourceUrl, reason }]`, ordered by the date the rule took effect.

These turn `2026-02` into `2026-12`. A correction is listed only when its source was opened and read.

## `findings.json`
Every number the story cites, computed by the pipeline and keyed by a stable id: `{ "<id>": { value, unit, snapshot, detail } }`.
The copy takes its numbers from here, from `meta.json` or from `passports.json`, including the constants of the method. The only numbers to type are those of an outside source, such as the number of destinations Henley counts, and each needs a link to that source.

Findings that compare years carry a `series` in `detail`, limited to the snapshots that can be compared on that measure. Where they compare with a first year, `since` is the id of that snapshot.
The build stops when a claim in `pipeline/claims.py` is no longer true. When a headline changes, change its claim there.

| Id | Value | Useful detail |
|---|---|---|
| `passport-count` | Passports covered | |
| `top-passport`, `bottom-passport` | Doors opened | `ranking` (20 rows of `iso3`, `value`, `rank`) |
| `passport-gap` | Top minus bottom | `series` with top, median and bottom per snapshot |
| `bottom-passport-small-places` | Doors of the bottom passport with fewer than 1.5 million people | `destinations`, `below` (the population limit) |
| `median-passport` | Doors of the passport in the middle | `series` |
| `typical-person-passport` | Doors of the person in the middle: line all people up by the doors their passport opens, and stop at half the population | `passport`, `populationFromOlderSource` |
| `people-below-median-passport` | Percent of people whose passport opens fewer doors than `median-passport` | `passports` |
| `open-share`, `no-visa-share` | Percent of corridors | `series` |
| `people-pairs-needing-a-visa` | Percent of pairs of people from different countries where the first needs a visa in advance to visit the second | |
| `most-open-destination`, `most-closed-destination` | Passports admitted | `ranking`, `tie` |
| `most-open-destination-tie` | Destinations that share first place | `destinations` with `out` and `in` |
| `open-hosts-below-median` | Percent of the most welcoming destinations whose own passport opens fewer doors than `median-passport`. The hosts are the 30 destinations that admit the most passports, plus any that tie with the 30th, 31 today. A passport exactly at the median is not below it | `hosts`, `below` |
| `admits-many-opens-few`, `opens-many-admits-few` | Passports admitted minus doors opened, for the most extreme country | `ranking` with `out`, `in`, `balance` |
| `top-passports-that-admit-most` | Percent of the top 50 passports whose country admits more than half of all passports | `admitting`, `passports` |
| `doors-against-welcomes` | Rank correlation of doors opened and passports admitted | |
| `one-way-pairs` | Percent of country pairs | `mutual`, `oneWay`, `closed` |
| `region-doors` | Percent of doors in Europe open to African passports | `back`, `regions`, `shares` (passport region by destination region) |
| `eu-shared-list` | Percent of the 172 non-EU passports that all 27 EU members treat alike. Alike means that all 27 let the passport in visa-free or with an ETA, or that none does. Differences between a visa on arrival, an e-visa and a visa do not count | `alike`, `passports` |
| `group-count`, `ungrouped-count` | Groups, and countries in none | `sizes`, `betweenGroups` (countries below `method-confidence-cutoff`), `countries` |
| `method-runs` | Times the method is run, each with its own fixed starting point. The best result is kept | |
| `method-confidence-cutoff` | Share of runs, from 0 to 1, below which a country stands between groups | |
| `one-way-share-inside`, `one-way-share-between` | Percent of pairs with an open door. Pairs with an ungrouped country are left out | `mutual`, `oneWay` |
| `one-way-share-inside-chance`, `one-way-share-between-chance` | The same share when the open doors are shuffled and every country keeps how many it opens and admits. Average of the shuffled worlds | `lowest`, `highest`, `shuffles` |
| `one-way-favours-more-doors` | Percent of all one-way pairs, inside, between and outside groups, that open for the passport with more open doors. Pairs with equal counts are left out | `favours`, `pairs`, `ties`, `chance` (the shuffled average) |
| `one-way-favours-largest-group` | Percent of one-way pairs between the largest group and another that let the largest group's citizens in. Do not use it as a claim about the group: shuffling gives nearly the same | `group`, `favours`, `pairs`, `chance` |
| `group-door-shares` | Percent of doors open from the largest group to the other groups | `back`, `groups`, `shares` (passport group by destination group, `ungrouped` last) |
| `group-strength` | Modularity | `stability`, `shuffled` (the same for five shuffled networks) |
| `group-robustness` | Lowest one-way share between groups under eight settings. A link is visa-free or ETA both ways, with the method's resolution at 1.0 (the one used), 0.8, 0.9, 1.1, 1.2 and 1.4. Then, at 1.0, a link is visa-free only, or includes visas on arrival. A higher resolution gives more and smaller groups | `settings` (how many), `runs` (per setting), `variants` (`resolution`, `links`, `groupSizes`, `oneWayInside`, `oneWayBetween`, `favoursGermanysGroup`) |
| `groups-with-arrival-links` | Groups if a visa on arrival also counts as a link | `groups` |
| `scattered-group-2014` | Groups that hold the eleven countries of the group published in 2014, today | `pairs` (among the eleven), `groupOf`, `confidence`, `twoWay` (today), `in2014` (the same three under the rebuilt rules), `opened`, `closed` (pairs that are two-way only today, or only in 2014), `inOtherReadings` (see below) |
| `groups-then-and-now` | Countries in another group than in 2014 | `compared`, `stayed`, `moved`, `closeCalls`, `perSetting`, `changes` (see below) |
| `middle-east-groups` | Groups across 16 Middle Eastern countries | `groupOf` per snapshot |
| `original-groups-reproduced` | How closely this method rebuilds the 2014 groups from the whole 2014 file. 1 is identical | `originalSingletons` (places alone in 2014), `singletonsExplained` (those with no link) |
| `biggest-climber`, `biggest-faller` | Change in visa-free and ETA destinations since January 2018 | `ranking` with `first`, `last`, `change`, `changeWithoutWholesale` |
| `passports-that-lost` | Passports with a lower count than in January 2018 | `passports` |
| `china-opening` | Passports China admits visa-free or with an ETA, leaving out Hong Kong, Macao and Taiwan in every year. `passports.json` and `wholesale-destinations` include them | `series`, `without`, `out` (destinations the Chinese passport opens), `snapshots` |
| `wholesale-destinations` | Destinations where the number of passports admitted visa-free or with an ETA differs by more than a third of all passports between January 2018 and now. This is the net change: passports gained and lost cancel out, and moves in the years between are ignored | `destinations`, `noVisaShareWithoutThem` |
| `pandemic-closure` | Highest percent of corridors shut | `series` with `closedToAll` |
| `rule-mix` | Percent of corridors that need a full visa | `series` with the percent per code |
| `definition-sensitivity` | How many of four definitions of a door support the main claims | `definitions` |
| `turkiye` | Doors opened | `rank`, `relations` (lists), `series`, `onlyInByGroup`, `onlyOutByGroup` |
| `legacy-disagreement` | Percent of corridors where the original 2014 file and January 2018 differ. Its snapshot is `2018`, because the file is not published as one | `compared`, `bothOpen`, `onlyIn2014`, `onlyIn2018`, `explained`, `explainedPercentByCause`, `rankAgreement` |
| `corrected-corridors` | Corridors changed by corrections | `corridors` (all of them), `opened`, `closed`, `baseDate` (of the snapshot they correct), `inForceOnBaseDate` (corridors whose rule had already taken effect by then, so the source had missed it), `checkedUntil` |

`groups-then-and-now` compares the `2014` groups with the latest ones:

- `moved` lists every country whose group id differs: `iso3`, `from`, `to`, `fromConfidence`, `toConfidence`, `robust`, `ownRules`, `drivenBy`. A group is `ungrouped` when the country has no mutual tie, and its confidence is then `null`.
- `closeCalls` lists every country, moved or stayed, for which that answer is not certain. An answer is certain when both confidences reach `method-confidence-cutoff` (or are `null`), all three other readings of 2014 put the country in the same group, and the method gives the same answer at resolution 0.9 and 1.1.
- `robust` is true for a move that is not in `closeCalls`. State a move as a fact only when it is robust, and do not write that a country in `closeCalls` stayed.
- `perSetting` is the number of countries in another group at each resolution. The one the site uses is `1.0`. At each resolution the groups of the two years are matched one to one so that they share as many members as possible, and a group without a match counts as a group of its own.
- `ownRules` is true when giving the country its own rules of 2014 today, in both directions, returns it to its group of 2014. When it is false, the countries around it moved.
- `drivenBy` lists the ids of single rule changes that return the country to its group of 2014 when they are taken back today. For most moves, none of the changes we tested was enough. We tested the entries of `data/changes-2014-2018.json` that touch the country, so changes since January 2018 were not tested. `changes` describes the ones that are listed: `id`, `effective`, `destinations`, `passports`, `sourceTitle`, `sourceUrl`.
- `effective` is a day, a month, a year or a range written `start/end`. The range `2014-08-07/2018-01-09` means that the rule differs between the two readings and the day is not known.

There are three other readings of 2014. The first takes the routes in doubt as the pages of 2014 have them. The second takes them, and the places in `notCovered`, as the original 2014 file has them. The third accepts only changes with a date: a route known only to have changed between the two readings keeps its rule of 2018. `inOtherReadings` gives the sizes of the parts the eleven fall into in each, in that order, largest part first. A country outside every group is a part of its own.

The eleven are not one group in any of the four readings. Do not write that they were one group in 2014 and have since come apart.

`opened` and `closed` compare 2014 with today and leave out the years between. Albania and Thailand let each other's citizens in without a visa in the snapshots of January 2025 and February 2026, and in neither 2014 nor today. Do not write that no pair opened.
