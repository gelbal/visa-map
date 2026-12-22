# ABOUTME: End-to-end test: rebuilds the whole dataset from data/raw and checks it against the contract.
# ABOUTME: The build must be deterministic and match the files committed in public/data byte for byte.
import json

import pytest

from pipeline import communities, export, fetch, groups

FILES = [
    "meta.json",
    "countries.json",
    "matrices.json",
    "communities.json",
    "passports.json",
    "corrections.json",
    "findings.json",
]


@pytest.fixture(scope="module")
def built(tmp_path_factory):
    directory = tmp_path_factory.mktemp("data")
    export.build(directory)
    return directory


@pytest.fixture(scope="module")
def data(built):
    return {name.removesuffix(".json"): json.loads((built / name).read_text()) for name in FILES}


def test_build_writes_exactly_the_contract_files(built):
    assert sorted(p.name for p in built.iterdir()) == sorted(FILES)


def test_build_reproduces_the_committed_files_byte_for_byte(built):
    for name in FILES:
        assert (built / name).read_bytes() == (fetch.ROOT / "public" / "data" / name).read_bytes(), name


def test_countries_and_matrices_share_one_order(data):
    order = data["matrices"]["order"]
    assert [c["iso3"] for c in data["countries"]] == order
    for rows in data["matrices"]["snapshots"].values():
        assert len(rows) == len(order)
        assert all(len(row) == len(order) for row in rows)
        assert all(row[i] == "-" for i, row in enumerate(rows))


def test_every_code_in_a_matrix_is_a_declared_category(data):
    declared = {c["code"] for c in data["meta"]["categories"]}
    used = {code for rows in data["matrices"]["snapshots"].values() for row in rows for code in row}
    assert used <= declared


def test_every_snapshot_is_described_and_dated_in_order(data):
    snapshots = data["meta"]["snapshots"]
    assert [s["id"] for s in snapshots] == list(data["matrices"]["snapshots"])
    assert [s["date"] for s in snapshots] == sorted(s["date"] for s in snapshots)
    assert data["meta"]["latestSnapshot"] == snapshots[-1]["id"]
    for snapshot in snapshots:
        assert snapshot["source"] and snapshot["license"] and snapshot["note"]
        assert isinstance(snapshot["comparableWithLatest"], bool)


def test_communities_cover_every_country_once(data):
    order = set(data["matrices"]["order"])
    for snapshot in data["communities"]["snapshots"].values():
        placed = [c for g in snapshot["groups"] for c in g["members"]] + snapshot["ungrouped"]
        assert sorted(snapshot["order"]) == sorted(placed) == sorted(order)
        assert all(sum(g["makeup"].values()) == len(g["members"]) for g in snapshot["groups"])
        assert len(placed) == len(set(placed))
        assert set(placed) <= order


def test_every_finding_has_a_value_a_unit_and_a_known_snapshot(data):
    ids = set(data["matrices"]["snapshots"])
    for key, finding in data["findings"].items():
        assert finding["value"] is not None, key
        assert finding["unit"], key
        assert finding["snapshot"] in ids, key


def test_pandemic_snapshots_are_flagged(data):
    assert [s["id"] for s in data["meta"]["snapshots"] if s["pandemic"]] == ["2020-11", "2021", "2022"]


def test_the_corrected_snapshot_says_how_many_corridors_were_corrected(data):
    corrected = data["meta"]["snapshots"][-1]["correctedCorridors"]
    assert corrected == sum(len(c["passports"]) for c in data["corrections"])
    assert corrected == data["findings"]["corrected-corridors"]["value"]


def test_the_rebuilt_snapshot_says_what_it_stands_for_and_what_it_cannot_show(data):
    rebuilt = [s for s in data["meta"]["snapshots"] if "reconstructed" in s]
    assert [s["id"] for s in rebuilt] == ["2014"]
    assert rebuilt[0]["comparable"] == {"opensDoor": False, "visaFree": False}
    described = rebuilt[0]["reconstructed"]
    assert described["standsFor"] == rebuilt[0]["date"] == "2014-08-07"
    then, base = (data["matrices"]["snapshots"][key] for key in ("2014", "2018"))
    changed = sum(a != b for before, after in zip(then, base) for a, b in zip(before, after))
    assert described["corridors"] == changed
    assert described["changes"] > 0 and described["sources"] > 0 and described["notCovered"]


def test_the_moves_since_2014_match_the_published_groups(data):
    groups_of = {
        key: {m: g["id"] for g in data["communities"]["snapshots"][key]["groups"] for m in g["members"]}
        for key in ("2014", data["meta"]["latestSnapshot"])
    }
    then, now = groups_of.values()
    moved = data["findings"]["groups-then-and-now"]["detail"]["moved"]
    outside = groups.UNGROUPED
    expected = {
        c: (then.get(c, outside), now.get(c, outside))
        for c in data["matrices"]["order"]
        if then.get(c, outside) != now.get(c, outside)
    }
    assert {m["iso3"]: (m["from"], m["to"]) for m in moved} == expected


def test_every_move_that_is_not_robust_is_a_close_call_and_no_robust_one_is(data):
    found = data["findings"]["groups-then-and-now"]
    close = found["detail"]["closeCalls"]
    assert close == sorted(set(close)) and set(close) <= set(data["matrices"]["order"])
    for move in found["detail"]["moved"]:
        assert move["robust"] == (move["iso3"] not in close), move["iso3"]


def test_a_low_confidence_in_either_year_is_a_close_call(data):
    found, snapshots = data["findings"], data["communities"]["snapshots"]
    cutoff = found["method-confidence-cutoff"]["value"]
    ends = [snapshots["2014"], snapshots[data["meta"]["latestSnapshot"]]]
    unsure = {c for end in ends for g in end["groups"] for c, share in g["confidence"].items() if share < cutoff}
    assert unsure and unsure <= set(found["groups-then-and-now"]["detail"]["closeCalls"])


def test_the_published_setting_gives_the_published_number_of_moves(data):
    found = data["findings"]["groups-then-and-now"]
    per_setting = found["detail"]["perSetting"]
    assert list(per_setting) == ["0.9", "1.0", "1.1"]
    assert per_setting["1.0"] == found["value"] == len(found["detail"]["moved"])


def test_every_other_reading_of_2014_places_all_eleven(data):
    readings = data["findings"]["scattered-group-2014"]["detail"]["inOtherReadings"]
    assert len(readings) == 3
    assert all(sum(sizes) == 11 and sizes == sorted(sizes, reverse=True) for sizes in readings)


def test_passports_agree_with_findings(data):
    rows, found = data["passports"]["passports"], data["findings"]
    assert max(r["out"] for r in rows.values()) == found["top-passport"]["value"]
    assert min(r["out"] for r in rows.values()) == found["bottom-passport"]["value"]
    assert sum(r["onlyOut"] for r in rows.values()) == found["one-way-pairs"]["detail"]["oneWay"]


def test_the_constants_of_the_method_are_exported_as_findings(data):
    found = data["findings"]
    assert found["method-runs"]["value"] == communities.SEEDS
    assert found["method-confidence-cutoff"]["value"] == communities.LEAST_CONFIDENCE
    robustness = found["group-robustness"]["detail"]
    assert robustness["settings"] == len(robustness["variants"]) == len(groups.SETTINGS)
    assert robustness["runs"] == groups.ROBUSTNESS_SEEDS


def test_countries_between_groups_are_those_below_the_confidence_cutoff(data):
    found, latest = data["findings"], data["communities"]["snapshots"][data["meta"]["latestSnapshot"]]
    cutoff = found["method-confidence-cutoff"]["value"]
    below = [iso3 for g in latest["groups"] for iso3, share in g["confidence"].items() if share < cutoff]
    assert found["group-count"]["detail"]["betweenGroups"] == below
