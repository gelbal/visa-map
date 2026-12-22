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

We checked whether our main claims depend on where the line is drawn by repeating the counts with four definitions, from visa-free only to everything except a full visa. The claims about one-way doors and about the middle passport hold under all four. The first place does not: the United Arab Emirates leads under our definition, and Singapore leads if visas on arrival are left out.

## Sources

| What | Source | Licence |
|---|---|---|
| Visa rules, 2018 to January 2025 | [ilyankou/passport-index-dataset](https://github.com/ilyankou/passport-index-dataset), one snapshot a year close to the start of January, plus November 2020 | MIT |
| Visa rules, 17 February 2026 | [imorte/passport-index-data](https://github.com/imorte/passport-index-data), which continues the same collection | MIT |
| Rule changes up to 21 December 2026 | Official notices and news reports, listed one by one in `data/corrections.json` | Facts, with a link each |
| Visa rules, 7 August 2014 | Rebuilt from the January 2018 snapshot and 246 entries of rule changes, listed one by one in `data/changes-2014-2018.json` | MIT for the snapshot. The changes are facts, with links |
| The original 2014 file | `legacy/2014/`, used only as a check | Not recorded |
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

**Four e-visas that the source calls online registration.** Côte d'Ivoire, India, Pakistan and Papua New Guinea have at some point been filed under "ETA". We count them as e-visas in every year. The source itself moved India and Pakistan to "e-visa" later, and the Henley data we checked against treats 254 of the 256 routes this affects today, to Côte d'Ivoire and Papua New Guinea, as needing a visa or an e-visa. With the source's label, the share of open routes would be 48.6% instead of 48.0%, and the middle passport would open 86 doors instead of 84.

**Taiwan's travel certificate.** Citizens of India, Indonesia, Laos, Myanmar and Vietnam can enter Taiwan with an online certificate, but only if they hold, or recently held, a visa or residence permit from Taiwan or from one of a list of richer countries. The source calls it an online registration for some of these passports and a visa for others. A rule that needs another country's visa is not open to the passport on its own, so we count all of them as needing a visa. Cambodia was in the same scheme until Taiwan [removed it on 1 August 2026](https://focustaiwan.tw/politics/202607170021).

## Comparing years

The source changed how it files its rules several times. We found four breaks:

1. **Before November 2020, e-visas and visas on arrival share one label.** We cannot separate them, so those routes have a code of their own and are never counted as open or closed.
2. **From November 2020 to January 2025, online registrations are filed as e-visas.** We restored them where the January 2020 or January 2025 snapshot lists the route as an online registration, starting from the year each scheme began. South Korea's and Kenya's schemes began during that period. The United Kingdom's began then too, in November 2023, but it replaced an online waiver for Gulf travellers that we count the same way. All other schemes are older. `data/eta-rules.json` links a page we opened for each one except Mexico's, which the source already filed as an online registration in January 2018. Some of those links show that a scheme existed by a certain date, and not its first day.
3. **From November 2020 to January 2022, border closures replace the usual rule** on up to 31% of routes. The spring 2020 files do not show the closures. In the three affected snapshots, a lower count means a closed border and says nothing about the visa policy behind it.
4. **Between 2020 and 2026 the source moved whole countries between "visa on arrival" and "e-visa"**, sometimes because the rule changed and sometimes because the label did. Cambodia, Djibouti and Iran each went from almost closed to almost fully open in one year this way.

So only one measure can be compared across the whole series from January 2018: destinations that are visa-free or need only an online registration. The story uses it whenever it compares years. Counts of all open doors describe the latest snapshot. Their world total can be followed from 2023, and individual countries should not be.

Even the comparable measure needs care. Thirteen destinations changed for more than a third of all passports at once. Some of those changes were real, such as Kenya's, Angola's and China's. Others look like a change of label: Qatar went from visa-free to visa on arrival, and Seychelles from 38 passports to none and then to 198 within three years. For every passport we therefore also publish the change without those thirteen. The largest gains (Kosovo, the United Arab Emirates, Qatar, China, Saudi Arabia) and losses (Vanuatu, Venezuela, Haiti) remain without them.

## The rules of 2014

The first version of this project, published on 7 August 2014, drew its groups from a file that has too many gaps to compare with today's data. To show how the groups have changed, we rebuilt the rules as they stood on that day.

**How they were rebuilt.** We started from the January 2018 snapshot, because it comes from the same collection and uses the same definitions as today's data. Then we took back what had changed since August 2014.

1. We read Wikipedia's visa policy page for each destination as it stood on 7 August 2014: 165 pages, plus one for the Schengen area.
2. Where a page differed from the snapshot, we also read it as it stood on 9 January 2018. We accepted a change only if the 2014 page differed from the snapshot and the 2018 page agreed with it.
3. We looked for the day of each change, first in the dated lists on the 2018 pages and then in government notices and news reports.
4. We did not accept a change without a day if the original 2014 file spoke against it too, or if the only dates we found were before August 2014. The rule of 2018 stands.

For eight island and Gulf states, the day they opened to citizens of the European Union is the day of their agreement with it. A script read the lists. We corrected its reading by hand for pages with an unusual layout. Two more changes come from government notices alone: Canada's online registration in 2016, and Hong Kong's for Indian citizens in 2017. Neither affects the groups.

In the file, the date is the day the visa requirement began or ended, and the code is the rule of January 2018. The two can belong to different years. Canada exempted Chileans on 22 November 2014, and the online registration they now need began on 15 March 2016.

**The result.** 1,970 routes (5% of all) were changed back: 1,773 opened between the two dates, 148 closed and 49 gained an online registration.

| When the rule changed | Routes |
|---|---|
| Known to the day | 1,412 |
| Known to the month or the year | 14 |
| In steps between June 2015 and March 2016 (Indonesia) | 153 |
| Only known to lie between the two readings | 391 |

Every entry links the page that shows the rule before the change and the source for the change itself. For 1,511 of the routes that source is Wikipedia too. We took facts from those pages, not their text, and each link leads to the exact version we read.

**What the reconstruction cannot know:**

- **Gaps in the pages.** The 2014 pages for Micronesia and Palestine list no nationalities. South Sudan became independent in 2011, and few pages of 2014 name it. For who enters Micronesia and Palestine, and for where a South Sudanese passport goes, "no change" may only mean that nobody wrote it down.
- **Late or wrong pages.** A page can lag behind the rule it describes. An error that stood on both dates cannot be seen this way.
- **Changes we did not find.** They are still in the rebuilt rules as they stood in 2018, which makes 2014 look more like 2018 than it was.
- **195 routes in doubt.** The 2014 page says something else than the snapshot, but the change failed one of the tests above. The largest case is Tanzania: its 2014 page lists seven exempt countries and leaves out the Commonwealth members that the original 2014 file has as exempt. These routes keep the rule of 2018.
- **The kind of visa.** We looked for changes in visa-free entry. Where a visa was needed, whether it was issued on arrival or in advance is taken from 2018 unless a listed change says otherwise.

For these reasons the rebuilt year is used only for the groups. It does not appear in any chart of how many doors a passport opens, and it cannot show how many doors the world gained.

### The original 2014 file

**Two names were wrong.** The original file lists 232 places, but two names appear twice. "Czech Republic" had been typed over Congo, and "Cook Islands" over the Cocos Islands. Alphabetical order, each country's entry for itself and the list of countries admitted all point to the same repair. In the original map this made Czechia look as if it admitted 11 passports when the file has 92 for it, and Congo did not appear at all.

**Its levels cannot be compared with later years.** The file marks a route as visa-free or not, and does not say what it means by that. Compared with January 2018, 12.1% of routes differ. We examined eleven destinations that make up a third of those differences:

- Five differ by definition. Samoa, Palau, Tuvalu and Seychelles gave everyone a visa or permit on arrival, which the 2014 file counts as visa-free. Sri Lanka's online registration was counted as a visa.
- Five differ because of an error in one of the files. The 2014 file says the Philippines admitted two passports, those of Brazil and Israel, and the Gambia none, when both had long visa-free lists.
- One is a change of policy. Indonesia exempted 15 countries in 2014 and 168 by 2018.

**Some of it was already out of date.** It has Senegal open to 24 passports that needed a paid visa there from 2013 to May 2015, and Georgia open to Iranians, whose exemption had ended in 2013.

The order of passports in the file is reliable all the same. It correlates at 0.97 with the order in 2018 and at 0.98 with the 193 passports in the Henley ranking of 2014.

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

**Names.** A group is named after the world regions where at least two thirds of its members are today. The groups of earlier years carry the same names, so that a group can be followed over time, and there the rule does not always hold: of the 64 members in 2014 of "Eastern and southern Africa and the Caribbean", 32 are in those regions. Every name leaves some members out: the group called "Asia and Russia" includes Brazil and Peru, and "Europe and the Americas" includes Japan and Australia. The names do not explain why a group exists, and nothing in the data does.

### Groups then and now

The same method, applied to the rebuilt rules of August 2014, finds six groups: Europe and the Americas (64 countries), Eastern and southern Africa and the Caribbean (64), West and Central Africa and the Maghreb (21), Asia and Russia (20), the Gulf states (6), and India, Nepal and Bhutan (3). Another 21 countries have no link. Today there are four groups, and 11 countries have no link.

46 of 199 countries are in another group now, and 153 are where they were. That is one reading of the network. The method has a setting, its resolution, that decides how readily it splits a group. We use 1.0. At 0.9 there are 44 countries in another group and at 1.1 there are 38, and they are not always the same ones.

So we checked each answer, "moved" or "stayed", in three ways:

- **Confidence.** The country lands with its group in at least 70% of the runs, or has no link at all, in both years.
- **Evidence.** Its 2014 group is the same in three other readings of 2014. The first takes the routes in doubt as the 2014 pages have them. The second takes those routes, and the three places the pages do not cover, as the original file has them. The third leaves out the 391 changes whose date we do not know.
- **Setting.** The answer is the same at 0.9 and at 1.1. There we match the groups of the two years by the members they share, because the groups differ too much to carry the same names.

20 of the 46 moves pass all of these, and we call them robust. Of the 153 countries that stayed, 19 fail at least one.

**What moved.** Nine of the 20 went from one group to another. The six Gulf states had a group of their own and are now with Asia and Russia, and so is China. The Marshall Islands and Palau are now with Europe and the Americas. The other eleven gained or lost their only links. Samoa, Timor-Leste, Tonga and Tuvalu joined Europe and the Americas, Congo and Equatorial Guinea joined West and Central Africa, Iraq, Maldives and Somalia joined Asia and Russia, and Sri Lanka has no link any more. South Sudan is the eleventh. The pages of 2014 hardly mention it, so we make no claim about it.

A country can move without any change to its own links. Bahrain and Kuwait had the same mutual links in 2014 as today. The countries around them changed.

**What is a close call.** 26 moves are not certain. Among them:

- India, Nepal and Bhutan had a group of their own in 2014 and are now with Asia and Russia, but at 1.1 they still have their own group today.
- Eight countries in Southeast Asia, among them the Philippines and Thailand, moved from the group of Eastern and southern Africa and the Caribbean to Asia and Russia. At 1.1 they were already with Asia and Russia in 2014.
- Ukraine moved from Asia and Russia to Europe and the Americas, but lands there in only 69% of the runs. At 1.1 it stays where it was.
- Micronesia and Peru change group at 1.0 and not at 1.1. Israel changes at 1.0 and not at 0.9.

**Which rule moved a country?** We take back one change at a time in today's rules and look for the groups again. If the country returns to its 2014 group, that change is named as the reason. We tested the changes between August 2014 and January 2018 that touch the country, and nothing after that. For Peru, Micronesia and Ukraine it is the exemption from Schengen visas, on 15 March 2016, 20 September 2016 and 11 June 2017. All three are close calls. For most moves, none of the changes we tested was enough. Pakistan shows what the test misses: its only link, with Trinidad and Tobago, ended after January 2018. This is a test of the model, not proof of what a government intended.

**The scattered group of 2014.** The original version showed a group of eleven countries on three continents: Albania, Bolivia, Bosnia and Herzegovina, Chile, Israel, Montenegro, North Macedonia, the Philippines, Serbia, Thailand and Türkiye. With the rebuilt rules, the eleven were already in three groups in August 2014: six with Europe and the Americas, three with Eastern and southern Africa and the Caribbean, and two with Asia and Russia. They are not together in any of the three other readings either, nor at resolution 0.9 or 1.1, where they also stand in three groups, though not the same three. Today seven are with Europe and the Americas and four with Asia and Russia.

Three of the eleven moved: Israel, the Philippines and Thailand. All three moves are close calls. So are four of the eight that stayed: Bolivia, whose place in 2014 holds in only 24% of the runs, Serbia, whose place today holds in 61%, and Bosnia and Herzegovina and Chile, which change group at 1.1.

Of the 55 pairs among the eleven, 33 were two-way in 2014 and 32 are now. The missing pair is Montenegro and Türkiye. That compares the two ends only. Albania and Thailand opened to each other in between, and Thailand's side has closed again.

If we use the original file wherever we have no dated change, 158 of the 199 countries keep their 2014 group. Of the eleven only Chile does, and barely. So the scattered group depends on that file, gaps included. We ran this test once by hand, and it is not part of the build. Applied to the original file as a whole, today's method comes close to the groups published in 2014 (0.89, where 1 is identical).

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
