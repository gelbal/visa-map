# ABOUTME: Reads the 2014 matrix that the original visualisation used and repairs two mislabelled countries.
# ABOUTME: Cells say only "visa-free" or not, so they get their own codes instead of the modern categories.
import csv
import json

from pipeline import fetch

LEGACY_DIR = fetch.ROOT / "legacy" / "2014" / "data"
NAME_TABLE = fetch.ROOT / "data" / "legacy-2014-names.csv"

# The file says only "visa-free" or not, and counts some visas on arrival as visa-free.
MARKED_OPEN, NOT_MARKED = "O", "X"

# Two names were typed twice. Alphabetical order, the self-entry of each row, the entrants of each
# column and the original community file all point to the same correction.
REPAIRED_POSITIONS = {43: "Cocos Islands", 47: "Congo"}


def original_pairs():
    """The file repeats two keys, so read it as pairs: a plain dict would drop two countries."""
    text = (LEGACY_DIR / "country_visas_refined.json").read_text()
    return json.loads(text, object_pairs_hook=list)


def original_names():
    return dict(original_pairs())["countriesList"]


def repaired_names():
    names = original_names()
    for position, name in REPAIRED_POSITIONS.items():
        names[position] = name
    return names


def repaired_rows():
    """{country: [0 or 1 for each country in repaired_names()]}"""
    originals, names = original_names(), repaired_names()
    rows = {}
    for label, row in original_pairs():
        if label == "countriesList":
            continue
        positions = [i for i, name in enumerate(originals) if name == label]
        own_position = max(i for i in positions if row[i] == 1)
        rows[names[own_position]] = row
    return rows


def iso3_by_name():
    with NAME_TABLE.open() as file:
        return {row["name"]: row["iso3"] for row in csv.DictReader(file)}


def load_matrix(order):
    """The 2014 matrix restricted to `order`. Countries absent from 2014 are unknown."""
    iso3 = iso3_by_name()
    column = {iso3[name]: i for i, name in enumerate(repaired_names())}
    rows = {iso3[name]: row for name, row in repaired_rows().items()}

    def code(passport, destination):
        if passport == destination:
            return "-"
        if passport not in rows or destination not in column:
            return "?"
        return MARKED_OPEN if rows[passport][column[destination]] else NOT_MARKED

    return {p: {d: code(p, d) for d in order} for p in order}


def original_communities():
    """{country: community number} as published in 2014."""
    with (LEGACY_DIR / "country_visa_communities.tsv").open() as file:
        published = {row["country_list"]: int(row["community"]) for row in csv.DictReader(file, delimiter="\t")}
    published["Palestinian Territory, Occupied"] = published.pop("Palestine, State of")
    return published
