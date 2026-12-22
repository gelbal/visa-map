# Who lets whom in

An interactive story about the visa rules between 199 countries, and the groups they form.

Choose a passport and it stays marked in orange from the first picture to the last. The story goes from your own open doors, to how any other passport compares, to the groups of countries that open their doors to each other. It ends in an explorer where you can ask your own questions.

This is a [Fırat Gelbal](https://fgelbal.com) project. It grew out of a preliminary study from August 2014, which is kept in [`legacy/2014`](legacy/2014) and still runs.

## Run it

You need [Node](https://nodejs.org) 24 or later and [uv](https://docs.astral.sh/uv/).

```bash
make setup
```

```bash
make dev
```

| Command | What it does |
|---|---|
| `make dev` | Starts the site at http://localhost:5173 |
| `make test` | Runs every test: pipeline, types, unit, end to end (needs Google Chrome) |
| `make build` | Writes the static site to `dist/`, which works from any folder on any file server |
| `make data` | Rebuilds `public/data/` from `data/raw/`, without the network |
| `make fetch` | Downloads the pinned sources again |
| `make geometry` | Rebuilds the simplified world map |

## How it fits together

```
data/raw  →  pipeline/ (Python)  →  public/data/*.json  →  src/ (Svelte, TypeScript)  →  dist/
```

The two halves meet only at the files described in [`docs/data-contract.md`](docs/data-contract.md). The findings that are the same for every reader come from `findings.json` by their id. The counts for a chosen passport are made from the matrices in the browser. The build stops if an id is missing, or if a claim that a headline depends on is no longer true.

| Read this | For |
|---|---|
| [`docs/methodology.md`](docs/methodology.md) | Sources, definitions, corrections, known gaps, contested places |
| [`docs/storyboard.md`](docs/storyboard.md) | Each scene, its claim, and the evidence for the main argument |
| [`docs/design-direction.md`](docs/design-direction.md) | What each colour means, type and motion |
| [`docs/stack.md`](docs/stack.md) | Why these tools, and how the drawing works |
| [`docs/story-brief.md`](docs/story-brief.md) | Research record: the 2014 version reviewed, a sourced timeline, related work |

## Update the data

1. A rule changed: add an entry with its date and source to `data/corrections.json`, then run `make data`.
2. A fresher full dataset exists: pin its address in `data/raw/sources.json`, describe it in `data/snapshots.json`, then run `make fetch` and `make data`.
3. Run `make test`. If a guarded claim fails, the story has changed and the copy needs a person to look at it.

## Limits

This is visual journalism made from public datasets, and not travel advice. The rules are for short visits on an ordinary passport, collected by volunteers and corrected from dated sources.

## Licence

The code and the text are under the [MIT licence](LICENSE). Data, map shapes and typeface keep their own licences, listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

Visa data from [passport-index-dataset](https://github.com/ilyankou/passport-index-dataset) and [passport-index-data](https://github.com/imorte/passport-index-data) (both MIT), collected from passportindex.org. Map and country details from [Natural Earth](https://www.naturalearthdata.com/). Population from the [World Bank](https://data.worldbank.org/indicator/SP.POP.TOTL) (CC BY 4.0).
