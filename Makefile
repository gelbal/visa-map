# ABOUTME: The common commands for the site (npm) and the data pipeline (uv).
# ABOUTME: Run `make setup` once, then `make dev`.
.PHONY: setup fetch data geometry dev test test-pipeline test-types test-unit test-e2e build

setup:
	npm ci
	uv sync

# Downloads the pinned sources into data/raw. Only needed to move to other sources.
fetch:
	uv run python -m pipeline fetch

# Rebuilds public/data from data/raw, without the network.
data:
	uv run python -m pipeline build

# Rebuilds the simplified world map from the atlases in node_modules.
geometry:
	npm run geometry

dev:
	npm run dev

# The suites do not depend on each other, so they run side by side.
test:
	$(MAKE) -j4 test-pipeline test-types test-unit test-e2e

test-pipeline:
	uv run pytest

test-types:
	npm run check

test-unit:
	npm run test:unit

# Builds the site first.
test-e2e:
	npm run test:e2e

build:
	npm run build
