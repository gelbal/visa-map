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


def test_the_original_file_is_compared_with_the_first_snapshot(data):
    assert data["meta"]["snapshots"][0]["id"] == "2018"
    for key in ("legacy-disagreement", "original-groups-reproduced"):
        assert data["findings"][key]["snapshot"] == "2018", key


def test_the_share_of_countries_whose_group_follows_the_map_can_be_counted_from_the_files(data):
    found, latest = (
        data["findings"]["groups-on-the-map"],
        data["communities"]["snapshots"][data["meta"]["latestSnapshot"]],
    )
    subregion = {c["iso3"]: c["subregion"] for c in data["countries"]}
    group = {m: g["id"] for g in latest["groups"] for m in g["members"]}
    neighbours = {}
    for iso3, key in group.items():
        neighbours.setdefault(subregion[iso3], []).append(key)
    most = {place: max(keys.count(key) for key in keys) for place, keys in neighbours.items()}
    detail = found["detail"]
    assert detail["countries"] == len(group)
    # Whichever group wins a tie, the same number of countries is in it.
    assert detail["alike"] == sum(most.values()) == len(group) - len(detail["exceptions"])
    assert found["value"] == round(100 * detail["alike"] / detail["countries"], 1)
    for exception in detail["exceptions"]:
        around = neighbours[subregion[exception["iso3"]]]
        assert exception["group"] == group[exception["iso3"]] != exception["around"]
        assert around.count(exception["around"]) == most[subregion[exception["iso3"]]]
    tied = {place for place, keys in neighbours.items() if sum(keys.count(key) == most[place] for key in set(keys)) > 1}
    assert detail["ties"] == sorted(tied)


def test_an_exception_on_the_map_below_the_confidence_cutoff_is_not_robust(data):
    found = data["findings"]
    between = found["group-count"]["detail"]["betweenGroups"]
    robust = [e["iso3"] for e in found["groups-on-the-map"]["detail"]["exceptions"] if e["robust"]]
    assert robust and not set(robust) & set(between)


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
