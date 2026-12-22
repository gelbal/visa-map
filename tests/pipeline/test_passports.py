# ABOUTME: Checks the per-passport table: doors out, doors in, the four relations and the yearly series.
# ABOUTME: The four relations must add up to the doors and to every other country.
import pytest

from pipeline import passports, snapshots

SERIES = snapshots.load()


@pytest.fixture(scope="module")
def table():
    return passports.table(SERIES)


def test_relations_add_up(table):
    others = len(table["passports"]) - 1
    for iso3, row in table["passports"].items():
        assert row["both"] + row["onlyOut"] == row["out"], iso3
        assert row["both"] + row["onlyIn"] == row["in"], iso3
        assert row["both"] + row["onlyOut"] + row["onlyIn"] + row["neither"] == others, iso3


def test_every_passport_says_how_many_others_share_its_rank(table):
    rows = table["passports"].values()
    ranks = [row["rank"] for row in rows]
    assert all(row["rankSharedWith"] == ranks.count(row["rank"]) - 1 for row in rows)
    assert {row["rankSharedWith"] > 0 for row in rows} == {True, False}


def test_known_relations_of_turkiye():
    latest = SERIES[-1]["matrix"]
    assert passports.relation(latest, "TUR", "JPN") == "both"
    assert passports.relation(latest, "TUR", "DEU") == "onlyIn"
    assert passports.relation(latest, "TUR", "MNE") == "neither"


def test_series_starts_in_2018_and_ends_with_the_latest_snapshot(table):
    assert table["series"][0] == "2018"
    assert table["series"][-1] == SERIES[-1]["id"]
    assert all(len(row["noVisa"]) == len(table["series"]) for row in table["passports"].values())


def test_series_shows_two_dated_policy_changes(table):
    kosovo, vanuatu = (dict(zip(table["series"], table["passports"][p]["noVisa"])) for p in ("XKX", "VUT"))
    # Schengen opened to Kosovo on 1 January 2024, and closed to Vanuatu in 2022.
    assert kosovo["2024"] - kosovo["2023"] > 25
    assert vanuatu["2023"] - vanuatu["2020"] < -25
