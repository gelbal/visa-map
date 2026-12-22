# ABOUTME: Checks the dated rule changes that turn January 2018 back into the rules of 7 August 2014.
# ABOUTME: Each change must be sourced, dated inside the window and match the 2018 snapshot it undoes.
from datetime import date

from pipeline import passport_index, reconstruction, snapshots
from pipeline.codes import CATEGORIES, NO_VISA

BASE = passport_index.load_all()["2018-01-09"]
CHANGES = reconstruction.load()
FIRST, LAST = date(2014, 8, 7), date(2018, 1, 9)


def test_a_date_can_be_a_day_a_month_a_year_or_a_range():
    def window(text):
        return reconstruction.window({"effective": text})

    assert window("2015-05-06") == (date(2015, 5, 6), date(2015, 5, 6))
    assert window("2016-02") == (date(2016, 2, 1), date(2016, 2, 29))
    assert window("2016") == (date(2016, 1, 1), date(2016, 12, 31))
    assert window("2014-08-07/2018-01-09") == (FIRST, LAST)


def routes():
    return [(p, d, c) for c in CHANGES for p in c["passports"] for d in c["destinations"] if p != d]


def test_every_change_is_dated_inside_the_window():
    for change in CHANGES:
        earliest, latest = reconstruction.window(change)
        assert earliest <= latest, change["id"]
        assert FIRST < latest and earliest <= LAST, change["id"]


def test_every_change_names_a_source_for_the_rule_before_and_for_the_change():
    for change in CHANGES:
        assert change["sourceUrl"].startswith("https://") and change["sourceTitle"], change["id"]
        assert change["ruleBeforeUrl"].startswith("https://"), change["id"]


def test_ids_and_routes_are_unique():
    assert len({c["id"] for c in CHANGES}) == len(CHANGES)
    pairs = [(p, d) for p, d, _ in routes()]
    assert len(set(pairs)) == len(pairs)


def test_every_change_matches_the_base_and_differs_from_the_rule_before():
    codes = {c["code"] for c in CATEGORIES} - {"-", "?", "C"}
    for passport, destination, change in routes():
        assert BASE[passport][destination] == change["code"], (change["id"], passport, destination)
        assert change["codeBefore"] in codes - {change["code"]}, change["id"]


def test_undoing_the_changes_touches_only_the_listed_routes_and_not_the_base():
    before = {p: dict(row) for p, row in BASE.items()}
    rebuilt = reconstruction.undo(BASE)
    assert BASE == before
    changed = {(p, d) for p in BASE for d in BASE if rebuilt[p][d] != BASE[p][d]}
    assert changed == {(p, d) for p, d, _ in routes()}


def test_the_2014_snapshot_is_the_reconstruction():
    first, second = snapshots.load()[:2]
    assert (first["id"], first["date"], second["id"]) == ("2014", "2014-08-07", "2018")
    assert first["matrix"] == reconstruction.undo(BASE)
    used = {code for row in first["matrix"].values() for code in row.values()}
    assert not used & {"?", "C"}
    assert first["reconstructed"]["corridors"] == len(routes())


def test_known_rules_of_august_2014():
    rules = snapshots.load()[0]["matrix"]
    # Exempt from Schengen visas since December 2009, December 2010 and April 2014.
    assert all(rules[p]["DEU"] in NO_VISA for p in ("MKD", "MNE", "SRB", "ALB", "BIH", "MDA"))
    # Exempt only after the agreements of 2015 to 2017.
    assert all(rules[p]["DEU"] == "R" for p in ("ARE", "COL", "PER", "GEO", "UKR"))
    assert rules["TUR"]["MNE"] in NO_VISA and rules["MNE"]["TUR"] in NO_VISA


def test_a_disagreement_is_never_also_a_change_and_really_differs():
    rebuilt = snapshots.load()[0]["matrix"]
    changed = {(p, d) for p, d, _ in routes()}
    for (passport, destination), code in reconstruction.disagreements().items():
        assert (passport, destination) not in changed
        assert (rebuilt[passport][destination] in NO_VISA) != (code in NO_VISA), (passport, destination)


def test_the_other_readings_change_only_what_is_in_doubt():
    rebuilt = snapshots.load()[0]["matrix"]
    doubted = set(reconstruction.disagreements())
    uncovered = set(reconstruction.uncovered_routes(rebuilt))
    by_page, by_file, dated_only = reconstruction.other_readings(rebuilt)

    def differs(other):
        return {(p, d) for p in rebuilt for d in rebuilt if rebuilt[p][d] != other[p][d]}

    assert differs(by_page) == doubted
    assert differs(by_file) <= doubted | uncovered
    undated = {(p, d) for p, d, c in routes() if not reconstruction.is_dated(c)}
    assert differs(dated_only) == undated
    assert all(dated_only[p][d] == BASE[p][d] for p, d in undated)


def test_a_change_is_dated_when_more_is_known_than_that_it_lies_between_the_two_readings():
    assert reconstruction.is_dated({"effective": "2015-05-06"})
    assert reconstruction.is_dated({"effective": "2015"})
    assert reconstruction.is_dated({"effective": "2015-06-12/2016-03-10"})
    assert not reconstruction.is_dated({"effective": "2014-08-07/2018-01-09"})


def test_what_the_pages_do_not_cover_is_a_destination_or_a_passport_with_a_reason():
    rebuilt = snapshots.load()[0]["matrix"]
    rows = reconstruction.not_covered()
    assert rows
    for row in rows:
        assert row["reason"] and len({"destination", "passport"} & set(row)) == 1
    uncovered = set(reconstruction.uncovered_routes(rebuilt))
    for row in rows:
        for other in set(rebuilt) - {row.get("destination"), row.get("passport")}:
            route = (other, row["destination"]) if "destination" in row else (row["passport"], other)
            assert route in uncovered
    assert all(p != d for p, d in uncovered)
