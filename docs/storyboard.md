# Storyboard

The build specification for the story. `story-brief.md` holds the evidence and the first draft of the copy. Where the two differ, this file wins.

**Title:** Who lets whom in
**Line under it:** Communities by visa relations. When it was made belongs in the end matter, not here
**Thesis:** Countries fall into a few large groups whose members mostly open doors to each other both ways. Between groups an open door is usually one-way, and it usually opens for the passport that already opens more doors.

**What the evidence supports.** The rules were shuffled while every country kept its own number of open doors, out and in. Two separate implementations agree on the result:

- Two-way doors inside groups go far beyond chance. About 24% of open pairs inside a group are one-way, against about 47% after shuffling.
- One-way doors between groups go only a little beyond it. The share is about 72%, against 65 to 69% after shuffling.
- The direction too. Most of it comes from some passports opening more doors than others: 77% favour the passport with more doors, against 74% after shuffling. Between passports with a similar number of doors, the largest group has no advantage.

So the story credits the groups with the two-way doors and nothing else. It gives the shuffled figure next to each share and does not say that numbers explain everything. It never says a group is favoured because it is that group.

One mark per country survives every scene. The reader's is orange from the first scene to the last.

## Scenes

| # | Id | Claim shown | Layout | Colour | Evidence on the graphic |
|---|---|---|---|---|---|
| 0 | opening | Passports open very different numbers of doors | bars under the title | openness | One bar per passport, height from zero, the reader's in orange. The picker sits inside a sentence: "I hold a passport from ___" |
| 1 | `choose` | A passport decides where you need permission first | map | openness | Reader's country in orange |
| 2a | `your-doors` | Where the reader can go | map | access | Direct labels on a few doors |
| 2b | `your-queues` | The same places by rule | by-access | access | Count beside every queue |
| 3a | `afghanistan-map` | Trade your passport for an Afghan one, and few doors stay open | map | comparison of the reader with AFG | Dark: open to both. Light: the doors the reader would lose. The smallest shared places named, because they are hard to find |
| 3b | `afghanistan-tiles` | Equal tiles show them | tiles | the same comparison | The same doors dark; all of them named. A phone has no room for that, so there the text lists them |
| 4a | `passports-ranked` | The count runs from few to many | by-doors | openness | Bars, one per passport, ordered by open doors, height from zero. Labels on top, bottom, middle and reader |
| 4b | `people-ranked` | Most people live in a country whose passport opens fewer doors than the middle one | by-people | openness | The same bars, now as wide as each country's population. Marks at half the world's people and at the middle passport. India, China, the United States and others named |
| 5 | `both-directions` | Letting everyone in does not mean being let in everywhere | by-balance | openness | Scatter. Across: doors the passport opens. Up: passports the country admits. Diagonal where they are equal. Outliers named, reader named. Marks that would cover each other move apart, by five doors at most, and the text says so |
| 6a | `two-doors` | What one-way means | tiles | relation, spotlight on the reader's examples | An arrow for each kind of door the reader has: both ways, out, in. Each stated in words |
| 6b | `one-way` | The reader's doors by direction | by-relation | relation | Four counted blocks |
| 7 | `groups` | Two-way doors form a few large groups, much tighter than chance would give | by-community | community | A plain label and count on each; countries between groups marked |
| 8a | `every-rule` | Open doors mostly go both ways inside a group, and one way between groups | matrix | relation of each pair | Every passport against every destination, ordered by group. Share of doors open written in each block. The reader's row and column outlined in orange |
| 8b | `between-groups` | The same thing for the reader | by-community | relation | Counts per group |
| 9a | `over-time` | Rules move in both directions | by-year | neutral lines | One line per passport, visa-free and online registration only, from January 2018. Named: Kosovo, Vanuatu, United Arab Emirates, reader |
| 9b | `scattered-group` | With better data, the scattered group of 2014 stands in several groups | by-community, rules of 2014 | community, spotlight on the eleven | Names on the eleven, in the groups that the rebuilt rules of August 2014 give. The Gulf states and South Asia still have groups of their own |
| 9c | `groups-since-2014` | Our method puts nearly one country in four in a different place today | by-community | each country's group in 2014 | Every tile moves to its group of today and keeps its colour of 2014, so a newcomer stands out by colour. Newcomers first. Dashed: between groups today. The reader's own move in the text, and whether it is a close call. Dated changes: Ukraine, Montenegro and Türkiye |
| - | explorer | | any | any | Opens on the last scene with the reader's passport |

## Why these pictures

- **3a and 3b** keep the reader in the picture. The passport that opens the fewest doors is only a fact until it is held against your own. An Afghan reader starts from the top passport instead.
- **6a** takes its examples from the reader's own passport: for each kind of door the most populous country, because most readers know it, as long as it is far enough away for an arrow to be read.
- **4a and 4b** make the claim readable. A recoloured tile grid asks the reader to trust the sentence. Here the middle passport and the middle person are two points on one chart, and the difference between them is a visible height.
- **5** is a claim about two quantities, so it gets two axes. It is also the view the 2014 version lacked: who a country lets in.
- **8a** is the payoff. All the rules, once, in an order that comes from the communities. Two-way groups are the solid blocks on the diagonal. One-way relations are the blocks that are filled on one side of the diagonal and empty on the other.
- **9b and 9c** are about change, not about the first version's mistakes. The rules of 2014 are rebuilt from dated changes, and both pictures use the same method. The groups still depend on the evidence we found and on the settings of the method, so the headline says "our method puts", only moves that pass every check are told as facts, and the rest is called a close call. How that was done is in "How we counted". The explorer uses the rebuilt rules for groups only.
- **9a** shows change with a line each, so gains and losses are both visible. It uses the only measure that is comparable since 2018 and says so.

## Rules for the graphic

- Headlines state the finding. Numbers come from `findings.json` by id, and the build fails if an id is missing.
- Label marks directly. Keep a legend only where a colour scale needs one, next to the marks.
- Axes start at zero.
- An arrow runs the way people may travel, and its head stays clear of the tile it points at.
- A picture is offered only for the years whose data can answer it. A pandemic closure is a lighter grey than a refusal, because it was not for good.
- The keyboard reaches everything a pointer does. Arrows move to a neighbour, a letter to the next country that starts with it.
- Group names are descriptions, so each scene that uses them shows the members as tiles.
- Every reader-specific sentence has a version for zero. Test with AFG, DEU, KEN, PSE, TUR and USA.
- What the rules leave out, and that this is not travel advice, is said once, in the end matter. The story itself carries no warnings.

## Explorer

Opens with the reader's passport. Every control visible on desktop, a sheet on phones.

1. **Compare two passports:** doors both open, doors only one opens.
2. **Out or in:** a country as a passport and as a destination.
3. **Any pair:** both rules in words, from the matrix, a tap on a country, or search.
4. **Year:** only the snapshots a view can support. The others are left out without comment.
5. **Starting points:** the Middle East across the groups; small states; countries in no group; the 2020 border closures.
6. A link that restores everything, and the browser's Back and Forward. A way back to the scene the reader came from, and a way back to the top. The passport stays chosen.

## End matter

About this project (visual journalism from public datasets, not travel advice, what the rules leave out, first drawn in 2014 with a link to the original in `legacy/2014/`), how we counted, what the data misses, contested places, sources and licences, and a link back to the top. One marked place is for a personal line by the author. Nobody drafts that line for them; it does not render while it is empty.
