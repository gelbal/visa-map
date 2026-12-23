# Stack

**Vite 8, TypeScript 6, Svelte 5, d3-geo and topojson-client, as static files.** Tested with Vitest and Playwright.

The page is one document with one stateful graphic, so the choice was judged on longevity, readability, size and animation speed.

| Alternative | Why not |
|---|---|
| Plain D3 | Hand-written enter, update and exit code for 199 countries and a picker. The 2014 version shows how steps then start to depend on each other |
| SvelteKit 3 | A router and server model for a single page. The one thing we need, story text in the HTML, is a small Vite plugin (`src/prerender.ts`) |
| Astro 7 | Good for text pages, but this page is one island, and serving from a relative path takes extra care |
| React 19 | Larger, and moving 199 countries on every frame means working around its rendering |

**What ships.** Four runtime packages: `svelte`, `d3-geo` (projection), `topojson-client` (map file) and the Overpass font. Gzipped, JavaScript is 75 kB, the page with the whole story 15 kB, the map 34 kB and the visa data 117 kB. The two font files add 85 kB. No third-party requests. Every URL is relative, so the site runs from any folder.

**Numbers in the story** come from `findings.json` by id (`src/data/story-facts.ts`). The build writes the story into the HTML, so an unknown id stops the build. `tests/unit/story-claims.test.ts` checks what the copy says about each named country.

**The 2014 site** is copied from `legacy/2014` into the build (`src/legacy.ts`) and still runs there.

**Tests** run side by side with `make test`, and as separate jobs in CI: types, unit and component tests, end-to-end tests at desktop and phone size, and the pipeline.

**Left out on purpose.** d3-zoom (the wheel already scrolls the story), d3-scale (the colour scale is one line), scroll-driven CSS animations (too recent in some browsers; anchor positioning is used once, with a fallback), any UI kit. TypeScript stays on 6 until `svelte-check` supports 7 without extra setup.

## Drawing

**SVG, not canvas.** Each country is an element that can be labelled, styled and tested. The one exception is the grid of all 39,402 rules, which is a canvas behind the countries: there the countries are the marks along its edges, and a cell is found by pointer, touch or arrow keys. Measured in Chrome 159 on an Apple M3 Max, 700 ms moves between all 15 scenes, with other work running on the machine:

| Moves | Full speed | 4x CPU slowdown |
|---|---|---|
| Desktop, 1440 px | 60 fps | 48 to 60 fps |
| Phone, 390 px | 59 to 60 fps | 50 to 60 fps |

The slowest move is queues to map. When the space for the figure changes, the map is projected again, which costs one long frame (70 to 150 ms slowed down). In a separate benchmark, canvas was about twice as fast at reshaping countries, but had to redraw everything for a zoom or a colour change.

**The first screen moves its own bars.** Its 199 bars are plain rectangles that the browser moves with CSS transitions, so no script runs for a frame. A second copy of the big picture would do the same for more work: main thread time per frame while the bars move, in a prototype of each, on the same machine:

| First screen | Desktop | Phone, 4x CPU slowdown |
|---|---|---|
| CSS transitions | 0.9 ms | 4.0 ms |
| A tween in script | 1.3 ms | 5.0 ms |
| The big picture again | 1.7 ms | 6.7 ms |

As built it takes 0.9 to 1.2 ms on the desktop and 4.5 to 6.5 ms on the phone, depending on what else the computer does. Both run at 60 fps, and the phone misses a single frame in some runs. At rest it takes nothing. It adds about 6 kB to the download.

**1:50m geometry, simplified** to 9,457 points and 106 kB. The ready-made 1:110m file is the same size and leaves out Singapore and Malta. Projection: Equal Earth, because the page compares countries and area should not mislead.

**Small states.** A country smaller than a third of a dot is drawn as a dot, and becomes its real shape when the map is close enough. Tile layouts give every country the same area.

## Contested places

`make geometry` builds the map from `visionscarto-world-atlas`, which is Natural Earth adjusted to United Nations views: Crimea is drawn with Ukraine, Western Sahara is whole, Gaza is present. Northern Cyprus and Somaliland are merged as in ISO 3166. Dashed lines mark Crimea, Western Sahara, Kashmir and the Golan Heights.

Known gap: on the Golan Heights only the ceasefire line is marked. The western edge is not in either atlas, so the area is still coloured with Israel.
