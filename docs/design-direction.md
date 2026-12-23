# Design direction

## Scene

Someone opens a link on a phone or laptop in daylight, with a few minutes to spare. They hold one passport, perhaps two, and have a feeling about what it is worth. They want to find themselves in the picture first and understand the world second.

That makes it a light theme: bright, legible, calm. The reference is the immigration hall, where a sign decides which queue you join. Clear lanes, large plain type, few colours, each with one job.

Things to stay away from: passport-stamp decoration, navy and gold, antique-map styling, dark "global network" glow, magazine serif with small monospace labels.

## Colour has fixed jobs

Colours carry meaning and keep it from the first screen to the last. Two of them are kept from the 2014 version, where green meant openness and orange meant the selected passport.

| Role | Colour | Used for |
|---|---|---|
| Open | deep green, light to dark | how many doors are open; a door that is open to you |
| Selected | orange | the reader's passport, and nothing else |
| Closed | warm grey | a visa is needed |
| Paperwork online | pale green with a hatch | e-visa, neither open nor closed |
| Unclear paperwork | light green with a hatch | visa on arrival or e-visa, in years when the source did not say which |
| No admission | near-black | entry refused |
| Unknown | paper with a dotted outline | no data, never confused with closed |
| Communities | a separate categorical set | only in community scenes, always with text labels |

Every pair that must be told apart is checked for colour-vision deficiency and has a second cue (label, texture, position). Sequential steps use round-number thresholds a reader can repeat, and percentile bins are gone.

Neutrals are tinted slightly towards green. No pure black or white.

## Type

One family with strong contrast of weight and size, drawn from road and airport signage: Overpass (variable, self-hosted, full Latin Extended for Türkiye, Côte d'Ivoire, São Tomé). Body text 18 to 20 px, 60 to 70 characters a line. Large numbers set in the same family. ISO codes appear in tiles because they are the codes printed in the passport itself.

## Opening

Light paper like the rest of the page, with the title in ink. The colour comes from the data: one bar for each passport, pale green for few open doors to deep green for many, across the full width. The reader's bar is orange and moves when they pick a passport, so the first screen already does what the story does. A coloured background would use up green, which has to mean "open" two seconds later.

The bars show three pictures of the same countries, one after another: the doors that each passport opens, then as wide as the populations, then in their groups. Each one prepares a scene of the story and leaves the finding to it. Height is the number of doors in all of them, on one scale that the highest bar fills.

- The show runs once and comes to rest on the first picture. It waits while somebody reads a bar, has the keyboard on the bars, chooses a passport, or cannot see both the caption and the pause button.
- A picture that the reader chooses stays. Pausing, pointing at a bar or choosing a passport ends a move at once, so a name never stands on the bar of another country.
- Bars are for reading. Only the picker changes the passport.
- The tag of a bar gives its count of doors in every picture, and then what its width or its place adds. The reader's tag steps back while the tag of another bar would cover it.
- Every group has its name under its own bars. Every picture keeps the same room for names and caption, so the bars never change their height.
- The bars take the height that the words leave, so the caption and the buttons are on the first screen too. The smallest phones need a short scroll.

## Layout

The map holds still and the words move. Desktop: the visual fills the right and centre, copy in a narrow column on the left with no card behind it. Phone: visual pinned to the top half, copy scrolling below, never on top of the data.

Small screens follow the same page, not a second version of it:

- Everything a thumb presses is at least 44 pixels high, and no text is smaller than 11 pixels, apart from the codes on tiles, which appear from 9 pixels.
- A field that brings up a keyboard moves to the top of the screen, and the word returns to its place once a country is chosen.
- A legend keeps its own room under the picture. It grows with the text size of the browser, up to 1.5 times. Where it would take more than 45% of a small picture, it gets short names first, and smaller letters after that.
- A phone held sideways gets both columns. In a window enlarged to 400% the words pass over a picture as high as the screen, after it has been seen in full.

Direct labels on the graphic. Legends only where a scale needs one, placed on the graphic itself. Every scene has a headline that states the finding.

## Motion

Things move only when the data or the layout changes. A country keeps its identity through every move, so readers can follow their own. 500 to 800 ms, ease-out, interruptible. With reduced motion, states change by cross-fade.

The first screen is the exception. Nobody has scrolled or pressed anything yet, so its pictures need time to be noticed: 1.9 seconds for a bar and a wave of 0.9 seconds from left to right, starting and ending gently. A picture that the reader asks for takes 1.25 seconds in all. With reduced motion nothing there plays by itself, also when it is switched on halfway.
