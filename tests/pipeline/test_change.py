# ABOUTME: Checks the findings that compare years, including the split between policy changes and relabelling.
# ABOUTME: Only visa-free and ETA counts may be compared, from January 2018 on.
from pipeline import change, snapshots

SERIES = snapshots.load()
CHANGES = change.passport_changes(SERIES)


def test_a_wholesale_destination_changed_for_more_than_a_third_of_passports():
    listed = {d["iso3"]: d for d in change.wholesale_destinations(SERIES)}
    assert {"KEN", "SYC", "LKA", "IDN"} <= set(listed)
    assert "CHN" in listed
    assert all(abs(d["last"] - d["first"]) > len(SERIES[-1]["matrix"]) / 3 for d in listed.values())


def furthest(key, count):
    """The passports that moved furthest, up for a positive count and down for a negative one."""
    ordered = [row["iso3"] for row in sorted(CHANGES, key=lambda row: row[key])]
    return set(ordered[-count:] if count > 0 else ordered[:-count])


def test_the_top_five_climbers_are_the_same_without_the_wholesale_destinations():
    assert furthest("change", 5) == {"XKX", "ARE", "QAT", "CHN", "SAU"}
    assert furthest("changeWithoutWholesale", 5) == furthest("change", 5)


def test_the_two_biggest_fallers_are_the_same_without_the_wholesale_destinations():
    assert furthest("change", -2) == {"VUT", "VEN"}
    assert furthest("changeWithoutWholesale", -2) == furthest("change", -2)


def test_change_is_last_minus_first():
    assert all(r["last"] - r["first"] == r["change"] for r in CHANGES)


def test_the_pandemic_closed_borders_and_they_reopened():
    closed = {row["snapshot"]: row["value"] for row in change.closed_series(SERIES)}
    assert closed["2020-11"] > 25
    assert closed["2023"] < 1


def test_chinas_opening_leaves_out_the_three_passports_whose_holders_enter_on_mainland_permits():
    everyone = next(row["series"] for row in change.destination_changes(SERIES) if row["iso3"] == "CHN")
    series = change.china_opening(SERIES)
    assert (series[0], series[-1]) == (14, 80)
    assert everyone[-1] - series[-1] == 3
    assert series[-5:] == sorted(series[-5:])
