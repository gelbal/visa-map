# How the numbers are made

This page explains where the visa data comes from, what each count means, what has been corrected, and which comparisons the data cannot support. The code is in `pipeline/`, and `make data` rebuilds every file in `public/data/` from `data/raw/` without a network connection.

## What is counted

The data has 199 passports. Each one is compared with the other 198 places, which gives 39,402 directed routes, such as "a Turkish passport at the German border". The rule recorded is the one for a short visit on an ordinary passport.

A door is **open** if you can travel without getting a visa first. That covers three rules:

- **Visa-free:** nothing to arrange.
- **Visa on arrival:** issued at the border.
- **Online registration (ETA):** a short form before the trip, such as the American ESTA. Most applications are approved automatically.

An **e-visa** is not an open door. It is a visa application made online, and it can be refused before you travel. "No admission" means the country refuses that passport.

The best-known ranking, the Henley Passport Index, counts almost the same kinds of open door. It scores 227 destinations, though, and we count 198, because many territories have no passport of their own. Henley puts Singapore first. On the 198 destinations both lists cover, the copy of its data that we checked puts the United Arab Emirates first, as ours does.

We checked whether our main claims depend on where the line is drawn by repeating the counts with four definitions, from visa-free only to everything except a full visa. The claims about one-way doors, and that more than half of all people live in countries whose passports open fewer doors than those of half of all countries, hold under all four. The first place does not: the United Arab Emirates leads under our definition, and Singapore leads if visas on arrival are left out.

## Sources

| What | Source | Licence |
|---|---|---|
| Visa rules, 2018 to January 2025 | [ilyankou/passport-index-dataset](https://github.com/ilyankou/passport-index-dataset), one snapshot a year close to the start of January, plus November 2020 | MIT |
| Visa rules, 17 February 2026 | [imorte/passport-index-data](https://github.com/imorte/passport-index-data), which continues the same collection | MIT |
| Rule changes up to 21 December 2026 | Official notices and news reports, listed one by one in `data/corrections.json` | Facts, with a link each |
| The file of the 2014 study | `legacy/2014/`, used only to check the method | Not recorded |
| Names, regions, codes and map points | [Natural Earth](https://www.naturalearthdata.com/) 5.1.2 | Public domain |
| Population in 2025 | [World Bank](https://data.worldbank.org/indicator/SP.POP.TOTL) | CC BY 4.0 |

`data/raw/sources.json` records the exact version of every file and a checksum. The visa files were collected from passportindex.org by the authors of those two projects. We did not collect anything from that site.

The World Bank has no figure for Taiwan or Vatican City, so those two use Natural Earth's older estimate. Kiribati's map point is set by hand to its capital, Tarawa. Natural Earth puts the label on Christmas Island, on the other side of the date line.

## The latest snapshot and its corrections

No open dataset with a licence we could use covered the whole of 2026. The last full collection is dated 17 February 2026, and some of its rules were already out of date that day.

We compared three candidates on 40 rule changes from 2025 and 2026 whose dates are known. Of the 27 in force by 17 February 2026, the February file had 17. A dataset built from Wikipedia had all 27, but we had taken the list of changes from Wikipedia, so that score proves little. That dataset also disagreed with two other sources on whole countries, such as Djibouti and Bolivia, and its licence would have applied to everything built from it.

We therefore kept the February file and corrected it. The latest snapshot, dated December 2026, is the February file with 351 routes changed (0.9% of all routes), in 44 dated entries. The February file is still there as its own snapshot.

- A correction is listed only if we opened and read its source. Each one has the date the rule took effect and a link.
- Five countries account for most of them: Nicaragua (98 routes) replaced its visa lists on 16 February 2026, Cabo Verde (93) suspended visas on arrival for 96 countries and territories on 1 January, Malawi (40) ended most of its exemptions on 3 January and has offered visas on arrival since 24 February, Togo (38) exempted all Africans on 18 May, and Thailand (35) replaced its lists on 15 September.
- Mauritania is on Cabo Verde's list and is still shown as visa-free. Our source has had it as visa-free, not as visa on arrival, since 2018. One outside source agrees and the other says a visa is needed, so we left it.
- For Malawi we used the government's own lists. Sri Lanka, Burkina Faso and Cameroon are on two of them, the one for visas on arrival and the one for visas in advance. For these three we kept the door as the source had it: open for Sri Lanka, closed for the other two. Nauru, Samoa and Tuvalu are on no list and stay visa-free.
- The [tourist board's page for Malawi](https://visitmalawi.mw/visas-immigration-and-customs/) contradicts itself about the Dominican Republic. Its table says visa-free and leaves out Dominica. Its list of exempt countries, like the official notice of 2 January 2026, names Dominica and leaves out the Dominican Republic. We think the table mixed up the two names, and kept the visa on arrival that our source has for the Dominican Republic. The door is open either way.
- As an outside check we compared the corrections with a copy of the Henley & Partners list dated 14 December 2026. We used it only to check, and no Henley data is in this project. It agrees with 349 of the 351 corrected routes on whether the door is open. The exceptions are Iran's rule for Lebanese travellers and Türkiye's for Montenegrins, whom Türkiye's foreign ministry has asked for a visa since 7 December.
- Agreement with Henley on whether a door is open rises from 98.0% to 98.8% of all routes.

We also compared the February file with two complete official lists. It matched the UK list of nationalities that need a visa for every passport except Nicaragua and Saint Lucia, both added in March 2026 and now corrected. On Türkiye's list, 177 of 198 entries could be matched by name. China and Montenegro differed and are now corrected. Six more differ: the ministry tells citizens of Armenia, the Bahamas, Grenada, Jamaica, Maldives and Mauritius to get an e-visa, and our data says visa on arrival. For Algeria and Libya the rule depends on the traveller's age, and we could not read a clear rule for Tanzania.

## Known gaps

The corrections cover the changes we found. They are not a full review of every rule.

**Reported, but not confirmed from a source we could read, so not corrected:**

- Iran may have replaced visas on arrival with e-visas for most visitors. Sources disagree.
- Croatia, Estonia, Lithuania, Slovakia and Slovenia lost visa-free entry to Nicaragua in February 2026 and reportedly regained it in October. They are shown as visa-free.
- Niger and Chad reportedly stopped admitting American citizens or issuing visas to them. They are shown as they were in February.
- Paraguay reportedly exempted Malaysia and the Philippines on 30 December 2025. Montenegro may have ended its exemption for Azerbaijan in January 2026. Brazil may now ask Mexicans for an e-visa.
- Morocco reportedly dropped its online registration for eight African countries in January 2026 and for Mali in April. This does not change any count.

**Limits of the source:**

- South Africa launched an online registration on 12 August 2026. By October it was reported to accept applications from 53 countries, but the government has published no full list, so we changed nothing. For 34 of the 53 our data says a visa is needed. Counting those as open doors would raise the share of open routes by 0.09 percentage points.
- 136 routes remain where both of the other sources disagree with ours on whether the door is open.
- American entry bans are shown only for the countries under a full ban. In 2026 the United States also stopped issuing visitor visas to citizens of other countries under a partial ban. Those routes still say "visa required".
- Sources disagree about Djibouti. Ours says every passport can get a visa on arrival, and another says most travellers need an e-visa. It should not be used as the example of an open country.
- Kenya counts as open to everyone because its online registration counts as an open door. Most visitors must apply before they fly.
- Montenegrins will need a visa for Russia from 30 December 2026, according to news reports. That is after our date.

## Where we depart from the source's labels

**Four e-visas that the source calls online registration.** Côte d'Ivoire, India, Pakistan and Papua New Guinea have at some point been filed under "ETA". We count them as e-visas in every year. The source itself moved India and Pakistan to "e-visa" later, and the Henley data we checked against treats 254 of the 256 routes this affects today, to Côte d'Ivoire and Papua New Guinea, as needing a visa or an e-visa. With the source's label, the share of open routes would be 48.6% instead of 48.0%, and half of all passports would open 86 doors or more, instead of 84.

**Taiwan's travel certificate.** Citizens of India, Indonesia, Laos, Myanmar and Vietnam can enter Taiwan with an online certificate, but only if they hold, or recently held, a visa or residence permit from Taiwan or from one of a list of richer countries. The source calls it an online registration for some of these passports and a visa for others. A rule that needs another country's visa is not open to the passport on its own, so we count all of them as needing a visa. Cambodia was in the same scheme until Taiwan [removed it on 1 August 2026](https://focustaiwan.tw/politics/202607170021).

## Comparing years

The source changed how it files its rules several times. We found four breaks:

1. **Before November 2020, e-visas and visas on arrival share one label.** We cannot separate them, so those routes have a code of their own and are never counted as open or closed.
2. **From November 2020 to January 2025, online registrations are filed as e-visas.** We restored them where the January 2020 or January 2025 snapshot lists the route as an online registration, starting from the year each scheme began. South Korea's and Kenya's schemes began during that period. The United Kingdom's began then too, in November 2023, but it replaced an online waiver for Gulf travellers that we count the same way. All other schemes are older. `data/eta-rules.json` links a page we opened for each one except Mexico's, which the source already filed as an online registration in January 2018. Some of those links show that a scheme existed by a certain date, and not its first day.
3. **From November 2020 to January 2022, border closures replace the usual rule** on up to 31% of routes. The spring 2020 files do not show the closures. In the three affected snapshots, a lower count means a closed border and says nothing about the visa policy behind it.
4. **Between 2020 and 2026 the source moved whole countries between "visa on arrival" and "e-visa"**, sometimes because the rule changed and sometimes because the label did. Cambodia, Djibouti and Iran each went from almost closed to almost fully open in one year this way.

So only one measure can be compared across the whole series from January 2018: destinations that are visa-free or need only an online registration. The story uses it whenever it compares years. Counts of all open doors describe the latest snapshot. Their world total can be followed from 2023, and individual countries should not be.

Even the comparable measure needs care. Thirteen destinations changed for more than a third of all passports at once. Some of those changes were real, such as Kenya's, Angola's and China's. Others look like a change of label: Qatar went from visa-free to visa on arrival, and Seychelles from 38 passports to none and then to 198 within three years. For every passport we therefore also publish the change without those thirteen. The largest gains (Kosovo, the United Arab Emirates, Qatar, China, Saudi Arabia) and losses (Vanuatu, Venezuela, Haiti) remain without them.

## How the groups are found

Two countries are linked if each lets the other's citizens in visa-free or with an online registration. One-sided openness is not a link. This matters because small states that admit everyone would otherwise tie the whole world together.

A standard method (Louvain) then looks for sets of countries with more links among themselves than their number of links would produce by chance. It depends partly on the order in which it visits countries, so we run it 200 times with fixed starting points and keep the best result.

- **Is it more than chance?** The method's score for the split is 0.22. In networks with the links shuffled at random it reaches 0.07. The method finds groups in those networks too, because it always returns the best split it can, but they are much looser. So finding groups proves nothing by itself. What counts is that the real ones are about three times as strong as those that chance gives.
- **Is it stable?** The 200 runs agree at 0.93 on a scale where 1 is identical. For each country we publish how often it lands with its group. Seven are below 70% and are marked as lying between groups: Brunei, Colombia, Ghana, Macao, São Tomé and Príncipe, Serbia and Ukraine.
- **Does the story depend on the settings?** We repeated it with eight combinations of settings. The number of large groups changes, but in all eight more than half of the open pairs between groups are one-way, and fewer than half inside them. If a visa on arrival also counts as a link, there are three groups: Europe with most of Latin America, Africa with South Asia and the island states, and Russia with China, Central Asia and much of the Middle East.
- **Eleven countries have no link** and belong to no group.

**What the groups explain, and what they do not.** Some passports open many doors and some countries admit nearly everyone, and those two facts alone produce many one-way doors. To see how many, we shuffled the open doors 40 times. In each shuffled world every country still opens the same number of doors and admits the same number of passports, but which ones is left to chance. The groups stay as they are.

| Pairs of countries with at least one open door | Real rules | Shuffled, average | Shuffled, range |
|---|---|---|---|
| One-way, inside a group | 23.8% | 47.1% | 45.3 to 48.2% |
| One-way, between groups | 71.5% | 69.1% | 68.6 to 69.9% |
| One-way doors that open for the passport with more doors, all pairs | 77.0% | 74.0% | |
| One-way doors that open for the largest group, between it and another | 86.9% | 83.9% | |

Two-way doors inside groups go far beyond chance. Part of the gap between 23.8% and 47.1% is built in, though: the groups are made from two-way doors, and the shuffle keeps the groups and moves the doors. To see how large that part is, we also looked for groups afresh in eight shuffled worlds. The method found five or six groups in each, and the one-way share inside them was 46 to 52%, far from the real 23.8%. That was a separate check and is not part of the build.

The other three rows are close to what the shuffle gives. One-way doors between groups, and the side they open for, follow almost entirely from some passports opening more doors than others. That is why the story says a one-way door usually opens for the passport with more doors, and never that a group is favoured. The figure for the largest group is still in `findings.json` as `one-way-favours-largest-group`, with its shuffled value beside it, but the story does not use it: that group holds most of the passports with many doors, so the number says little about the group.

**Names.** A group is named after the world regions where at least two thirds of its members are today. Earlier snapshots carry the same names, so that a group can be followed over time, and there the share can be a little lower: in January 2023, 30 of the 48 members of "Eastern and southern Africa and the Caribbean" were in those regions. Most names leave some members out: the group called "Asia and Russia" includes Brazil and Peru, and "Europe and the Americas" includes Japan and Australia. The names do not explain why a group exists, and nothing in the data does.

**Do the groups follow the map?** Mostly. For each of the 22 subregions of the United Nations we take the group that has the most of its countries. Of the 188 countries that belong to a group, 158 (84.0%) are in the group that is most common around them, and 30 are not.

An exception is robust if the country lands with its group in at least 70% of the runs, and if it is in the same group when the method splits a little less readily or a little more (resolution 0.9 and 1.1, where we use 1.0). We recognise a group at another resolution by one country in it, such as Germany or Russia. 23 of the 30 pass. The seven that do not are Brazil, the Gambia, Ghana, Macao, Moldova, Peru and São Tomé and Príncipe. The test is about the country's own group. What is most common around it can change as well: at 1.1 Bolivia is in the most common group of South America, and Kiribati in one of the two that share first place in Micronesia. The share itself moves little: it is 85.1% at 0.9 and 81.9% at 1.1. We worked out those two shares once by hand, and they are not part of the build.

Eastern Asia is the only subregion with a tie: three of its places are with Europe and the Americas (Japan, South Korea and Taiwan) and three with Asia and Russia (China, Macao and Mongolia). In a tie, the group with more members worldwide counts as the most common one, so the second three are listed as exceptions. The other choice would list the first three instead, and the share would be the same.

## The preliminary study of 2014

The first version of this project, published on 7 August 2014, was a preliminary study. It drew groups of countries from a file of visa rules for 232 places. It still runs, and its code and data are in `legacy/2014/`.

We use it to check the method. Applied to the file of 2014, the method described above finds nearly the same groups as the ones published then: they agree at 0.89 on a scale where 1 is identical.

We do not compare its numbers with later ones, for three reasons:

- **It does not say what it counts.** The file marks a route as visa-free or not, and where it came from is not recorded. It counts visas on arrival in Samoa, Palau, Tuvalu and Seychelles as visa-free, and Sri Lanka's online registration as a visa.
- **It has gaps and errors.** It says that the Gambia admits no passport and the Philippines two, when both had long visa-free lists. Two names were typed over others: "Czech Republic" over Congo, and "Cook Islands" over the Cocos Islands. We repair those two names before we use the file.
- **The differences are too large to be policy alone.** 12.1% of its routes differ from January 2018. Eleven destinations make up more than a third of those differences, and only one of them, Indonesia, is there because its rules changed.

## Contested places

A place has a row if it issues its own passport and our source lists it. A row says nothing about its legal status. Kosovo, Taiwan, Palestine, Hong Kong and Macao have rows, so the text says "places" or "passports" when a count includes them. Crimea, Western Sahara, Northern Cyprus, the Golan Heights, Somaliland and the disputed parts of Kashmir have none, because the source does not list passports for them. Entry rules there can differ from those of the country the map draws them with or beside.

The source files Hong Kong, Macao and Taiwan as visa-free for China. Residents of all three enter the mainland on permits that China issues to them, and the source changed its label for them after 2018 without a change of rule that we know of. They say nothing about whether China opened to other countries, so the count of passports China admits leaves them out in every year. It rises from 14 in January 2018 to 80 now. With them it would be 83. In all other counts their routes to China stay as the source has them.

Dashed lines on the map mark Crimea, Western Sahara, the Golan Heights and Kashmir as disputed. Drawing a line there takes no position on where it should be.

- **Crimea and Western Sahara** follow United Nations maps. Crimea is drawn with Ukraine, and Western Sahara is shown whole and without data.
- **The Golan Heights** do not. They are coloured with Israel, which controls them, because that is how the map file we use draws them. The United Nations regards them as occupied Syrian territory. In 1981 the Security Council [declared Israel's law on the Golan to have no legal force](https://en.wikipedia.org/wiki/United_Nations_Security_Council_Resolution_497). The dashes follow the ceasefire line between the two sides, in simplified form.
- **Kosovo, Palestine and Taiwan** are drawn as separate shapes with ordinary borders and no dashes, because each has its own passport and its own colour here. That too says nothing about their status.

## Rules are not the same as travel

These are published rules for short visits on an ordinary passport. Real journeys also depend on fees, refusals, flights and money. Some people hold two passports, or a residence permit that opens other doors. The data does not cover work, study or settling.

The interest here is visual journalism and the analysis of public datasets. This is not travel advice.
