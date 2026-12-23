# Data contract

The pipeline (`pipeline/`, Python) writes static JSON to `public/data/`. The site (`src/`, TypeScript) only reads it.
Neither side reaches into the other. Change this file first, then both sides.

Country identity is **ISO 3166-1 alpha-3** everywhere (`XKX` for Kosovo). Names are for display only and never used as join keys.

## `meta.json`
`{ generatedAt, latestSnapshot, snapshots: [{ id, date, source, sourceUrl, sourceCommit?, license, comparableWithLatest, comparable: { opensDoor, visaFree }, pandemic, correctedCorridors?, note }], categories: [{ code, key, label, opensDoor }] }`

- `generatedAt` is the date of the newest data, not of the build, so rebuilding never changes a byte.
- `comparable.opensDoor`: door counts (`F`+`A`+`T`) mean the same thing as in the latest snapshot. `comparableWithLatest` repeats this value.
- `comparable.visaFree`: visa-free and ETA counts (`F`+`T`) mean the same thing as in the latest snapshot. True for every snapshot at present.
- `pandemic` is true for `2020-11`, `2021` and `2022`, when border closures hide the usual rules. Draw these apart from the others.
- `2026-02` is the last full collection by the source. `2026-12`, the latest, is the same matrix plus the rule changes in `corrections.json`. Only `2026-12` has `correctedCorridors`, the number of corridors changed. The page lists the corrections with their dates and sources under "How the doors are counted".
- Door counts per destination jump between years because the source moved whole destinations between visa on arrival and e-visa. Over time, use visa-free and ETA counts. If a door count must be shown over time, use the world total, from 2023 on.
- `categories[].opensDoor` is `true`, `false` or `null`. `null` means "cannot say": never count it as open or closed.

## `countries.json`
Array ordered the same as every matrix row and column: `{ iso3, iso2, numeric, name, region, subregion, schengen, population, lon, lat }`.
`schengen` is `true` for the 29 members of the Schengen area on the date of the latest snapshot. Older snapshots have to be checked for themselves: members joined in between.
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
| `V` | on-arrival-or-e-visa | The source filed both under one label. Only in `2018`, `2019`, `2020` | `null` |
| `-` | self | Passport equals destination | n/a |
| `?` | unknown | No data. No snapshot has such a route at present | n/a |

## `communities.json`
`{ method, snapshots: { "<id>": { modularity, stability, groups: [{ id, members: [iso3...], confidence: { iso3: 0..1 }, makeup: { region: count } }], ungrouped: [iso3...], order: [iso3...] } } }`

- Group `id` is stable across snapshots, so a colour can be tied to it: `west`, `commonwealth`, `eurasia`, `west-africa`, `gulf`, `south-asia`, `sudan-syria`. Not every group exists in every snapshot. Groups are listed largest first, and groups of equal size in the order given here.
- Groups have no names here. The page names each one after the part of the world where more than half of its members are (`groupPlaces` in `src/data/facts.ts`), and says on which continents its members are, because no region describes all of them. `makeup` counts the members per UN region, largest first. Never show a group `id` on the page.
- `order` lists all 199 countries for the matrix view: group by group, largest first, then by open doors, with the ungrouped countries last.
- `modularity` is the score of the split, where 0 is no better than chance. `stability` says how much the runs agree, where 1 is identical.
- `confidence` is the share of runs in which the country landed with most of its group. Below the finding `method-confidence-cutoff`, a country stands between groups. `method-runs` is the number of runs.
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
| `schengen-doors` | Members of the Schengen area, all of which are destinations | `members`, `opensAll` and `opensNone` (passports from outside), `halfway` (doors at the halfway mark `withSchengen`, members included, and `without`) |
| `schengen-split-passports` | Passports from outside that open some of the Schengen doors and not all | `passports` |
| `many-doors-with-schengen` | Percent of the passports with more than 100 doors that open the Schengen doors. A member opens those of the other members | `moreThan`, `passports`, `withSchengen` (how many), `without` (which ones) |
| `gap-beyond-schengen` | Doors at the halfway mark of the passports that open the Schengen doors, minus the same for the others, with the Schengen doors themselves left out on both sides | `withSchengen`, `without` |
| `flipped-hosts` | Percent of the countries in West and Central Africa (the subregions Western Africa and Middle Africa) that let in passports with fewer doors: at the halfway mark, the passports they let in open fewer doors than the ones they keep out | `flipped` (`iso3`, `in`, `letIn`, `keptOut`), `others`, `countries` |
| `flipped-hosts-elsewhere` | The same for the rest of the world | `flipped`, `countries` (all others, also those that let in everybody or nobody) |
| `flipped-hosts-closed-to-top` | How many of the top 50 passports open none of the doors of `flipped-hosts` | `passports` (how many are in the top 50, with ties), `opening` (those that open at least one) |
| `flipped-hosts-with-e-visa` | How many of the `flipped-hosts` offer an e-visa to more than half of the passports they keep out | `hosts` |
| `flipped-hosts-african` | Percent of the open doors of `flipped-hosts` that are open to African passports | `african`, `doors` |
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
| `groups-on-the-map` | Percent of the countries in a group whose group is the most common one in their UN subregion (`subregion` in `countries.json`). Ungrouped countries are left out everywhere | `alike`, `countries` (all that are in a group), `exceptions`, `ties` (see below) |
| `middle-east-groups` | Groups across 16 Middle Eastern countries | `groupOf` per snapshot |
| `original-groups-reproduced` | How closely this method finds the groups published in 2014 again, from the whole file of that preliminary study. 1 is identical. Its snapshot is `2018`, the first one, because the file is not published as one | `originalSingletons` (places alone in 2014), `singletonsExplained` (those with no link) |
| `biggest-climber`, `biggest-faller` | Change in visa-free and ETA destinations since January 2018 | `ranking` with `first`, `last`, `change`, `changeWithoutWholesale` |
| `passports-that-lost` | Passports with a lower count than in January 2018 | `passports` |
| `china-opening` | Passports China admits visa-free or with an ETA, leaving out Hong Kong, Macao and Taiwan in every year. `passports.json` and `wholesale-destinations` include them | `series`, `without`, `out` (destinations the Chinese passport opens), `snapshots` |
| `wholesale-destinations` | Destinations where the number of passports admitted visa-free or with an ETA differs by more than a third of all passports between January 2018 and now. This is the net change: passports gained and lost cancel out, and moves in the years between are ignored | `destinations`, `noVisaShareWithoutThem` |
| `pandemic-closure` | Highest percent of corridors shut | `series` with `closedToAll` |
| `rule-mix` | Percent of corridors that need a full visa | `series` with the percent per code |
| `definition-sensitivity` | How many of four definitions of a door support the main claims | `definitions` |
| `turkiye` | Doors opened | `rank`, `relations` (lists), `series`, `onlyInByGroup`, `onlyOutByGroup` |
| `legacy-disagreement` | Percent of corridors where the file of the 2014 study and January 2018 differ. Its snapshot is `2018`, because the file is not published as one | `compared`, `bothOpen`, `onlyIn2014`, `onlyIn2018`, `explained`, `explainedPercentByCause`, `rankAgreement` |
| `corrected-corridors` | Corridors changed by corrections | `corridors` (all of them), `opened`, `closed`, `baseDate` (of the snapshot they correct), `inForceOnBaseDate` (corridors whose rule had already taken effect by then, so the source had missed it), `checkedUntil` |

The halfway mark of a set of passports is the number of doors that half of them open or fewer. With an even number of passports it is the lower of the two in the middle, so it is always a count that a passport has.

`groups-on-the-map` compares each group with the map:

- `exceptions` lists the countries in another group than the most common one around them, by `iso3`: `iso3`, `group`, `around` (the most common group in the subregion) and `robust`.
- `robust` is true when the confidence of the country reaches `method-confidence-cutoff` and it is in the same group at resolution 0.9 and 1.1. A group is recognised at another resolution by its anchor country (`ANCHORS` in `pipeline/communities.py`). A group without an anchor there is a different group. Name a country as an exception only when it is robust.
- `ties` lists the subregions where two or more groups share first place. There the group with more members worldwide counts as the most common one. That choice decides which countries are listed as exceptions, and not how many, so do not name a country from these subregions as an exception, even when it is robust.
