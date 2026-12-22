# ABOUTME: Checks the cited corrections and how they turn the last full snapshot into the latest one.
# ABOUTME: A correction must be sourced, dated, change something, and leave the raw snapshot alone.
from datetime import date

from pipeline import corrections, findings, passport_index, snapshots
from pipeline.codes import OPEN

BASE = passport_index.load_all()["2026-02-17"]
LISTED = corrections.load()
CHECKED_ON = date(2026, 12, 21)


def corridors():
    return [(p, c["destination"], c["code"]) for c in LISTED for p in c["passports"]]


def test_every_correction_names_a_source_and_a_date_that_has_passed():
    for correction in LISTED:
        assert correction["sourceUrl"].startswith("https://"), correction["id"]
        assert correction["sourceTitle"] and correction["reason"], correction["id"]
        assert "wikipedia" not in correction["sourceUrl"], correction["id"]
        assert date.fromisoformat(correction["effective"]) <= CHECKED_ON, correction["id"]


def test_ids_and_corridors_are_unique():
    assert len({c["id"] for c in LISTED}) == len(LISTED)
    pairs = [(p, d) for p, d, _ in corridors()]
    assert len(set(pairs)) == len(pairs)


def test_every_correction_changes_the_base():
    for passport, destination, code in corridors():
        assert BASE[passport][destination] != code, (passport, destination)


def test_applying_corrections_changes_only_the_listed_corridors_and_not_the_base():
    before = {p: dict(row) for p, row in BASE.items()}
    corrected = corrections.apply(BASE)
    assert BASE == before
    changed = {(p, d, corrected[p][d]) for p in BASE for d in BASE if corrected[p][d] != BASE[p][d]}
    assert changed == set(corridors())


def test_the_latest_snapshot_is_the_corrected_one_and_the_raw_one_stays_beside_it():
    raw, latest = snapshots.load()[-2:]
    assert (raw["id"], latest["id"]) == ("2026-02", "2026-12")
    assert raw["matrix"] == BASE
    assert latest["matrix"] == corrections.apply(BASE)
    assert latest["correctedCorridors"] == len(corridors())
    assert "correctedCorridors" not in raw


def test_known_changes_of_2026_are_in_the_latest_snapshot():
    latest = snapshots.load()[-1]["matrix"]
    assert latest["CHN"]["TUR"] == "F"
    assert latest["MNE"]["TUR"] == "R" and latest["TUR"]["MNE"] == "R"
    assert latest["GBR"]["CHN"] == "F" and latest["CAN"]["CHN"] == "F"
    assert latest["SYR"]["USA"] == "N"
    assert all(latest[p]["TGO"] in OPEN for p in ("MAR", "ZAF", "EGY", "KEN"))


def test_malawi_follows_the_lists_its_government_published_in_2026():
    latest = snapshots.load()[-1]["matrix"]
    assert {latest[p]["MWI"] for p in ("GBR", "USA", "DEU", "ARE", "LKA")} == {"A"}
    assert {latest[p]["MWI"] for p in ("AGO", "RWA", "GHA", "ZMB", "PHL")} == {"F"}
    assert {latest[p]["MWI"] for p in ("CHN", "RUS", "IND", "TUR", "CMR")} == {"E"}


def test_the_finding_separates_rules_the_base_missed_from_rules_that_came_later():
    detail = findings.correction_findings(snapshots.load())["corrected-corridors"]["detail"]
    later = sum(len(c["passports"]) for c in LISTED if c["effective"] > detail["baseDate"])
    assert (detail["baseDate"], detail["checkedUntil"]) == ("2026-02-17", CHECKED_ON.isoformat())
    assert detail["inForceOnBaseDate"] + later == len(corridors())
    assert detail["inForceOnBaseDate"] > later > 0
