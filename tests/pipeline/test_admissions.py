# ABOUTME: Checks which passports destinations let in: the Schengen countries together, and places that turn the ranking round.
# ABOUTME: A tiny matrix tests the counting by hand, and the real data tests what the story says.
import pytest

from pipeline import admissions, countries, findings, metrics, snapshots

LATEST = snapshots.load()[-1]
TABLE = countries.load(sorted(LATEST["matrix"]))
FOUND = admissions.compute(LATEST, TABLE)

# AAA opens three doors, BBB and CCC two, DDD one and EEE none.
MATRIX = {
    "AAA": {"AAA": "-", "BBB": "F", "CCC": "F", "DDD": "R", "EEE": "F"},
    "BBB": {"AAA": "F", "BBB": "-", "CCC": "F", "DDD": "R", "EEE": "R"},
    "CCC": {"AAA": "F", "BBB": "T", "CCC": "-", "DDD": "E", "EEE": "R"},
    "DDD": {"AAA": "R", "BBB": "A", "CCC": "R", "DDD": "-", "EEE": "R"},
    "EEE": {"AAA": "R", "BBB": "R", "CCC": "R", "DDD": "R", "EEE": "-"},
}


def test_passports_are_split_by_how_many_of_the_doors_they_open():
    assert admissions.split_by_doors(MATRIX, ["BBB", "CCC"]) == {"all": ["AAA"], "some": ["DDD"], "none": ["EEE"]}


def test_half_of_the_passports_on_each_side_of_a_door_open_this_many_doors_or_fewer():
    assert metrics.scores(MATRIX) == {"AAA": 3, "BBB": 2, "CCC": 2, "DDD": 1, "EEE": 0}
    # BBB lets in AAA, CCC and DDD, and keeps out EEE.
    assert admissions.halfway_doors(MATRIX, "BBB") == {"letIn": 2, "keptOut": 0}
    assert admissions.halfway_doors(MATRIX, "EEE") == {"letIn": 3, "keptOut": 2}


def test_a_country_that_lets_in_nobody_has_no_two_sides():
    assert admissions.halfway_doors(MATRIX, "DDD") is None


def test_schengen_has_29_members_and_leaves_out_ireland_and_cyprus():
    assert len(countries.SCHENGEN) == 29
    assert set(countries.SCHENGEN) == set(findings.EU) - {"IRL", "CYP"} | {"CHE", "NOR", "ISL", "LIE"}


def test_the_country_table_says_who_is_in_schengen():
    assert [c["iso3"] for c in TABLE if c["schengen"]] == sorted(countries.SCHENGEN)


def test_no_outside_passport_opens_only_some_of_the_schengen_doors():
    doors = FOUND["schengen-doors"]
    assert doors["value"] == 29
    assert len(doors["detail"]["opensAll"]) + len(doors["detail"]["opensNone"]) == 199 - 29
    assert FOUND["schengen-split-passports"]["value"] == 0


def test_schengen_members_open_each_others_doors():
    matrix = LATEST["matrix"]
    for passport in countries.SCHENGEN:
        assert all(matrix[passport][place] in "F-" for place in countries.SCHENGEN), passport


def test_most_passports_with_many_doors_have_the_schengen_doors_among_them():
    detail = FOUND["many-doors-with-schengen"]["detail"]
    assert detail["moreThan"] == 100
    assert detail["withSchengen"] + len(detail["without"]) == detail["passports"]
    assert detail["without"] == ["QAT", "RUS", "TUR"]


def test_the_schengen_doors_are_not_the_whole_difference():
    detail = FOUND["gap-beyond-schengen"]["detail"]
    assert FOUND["gap-beyond-schengen"]["value"] == detail["withSchengen"] - detail["without"]
    # The doors of the 29 are left out on both sides, and the rest still differ by a wide margin.
    assert detail["withSchengen"] > 1.5 * detail["without"]


def test_the_countries_that_turn_the_ranking_round_let_in_passports_with_fewer_doors():
    found = FOUND["flipped-hosts"]
    assert found["value"] == pytest.approx(100 * len(found["detail"]["flipped"]) / found["detail"]["countries"])
    assert all(row["letIn"] < row["keptOut"] for row in found["detail"]["flipped"])
    assert {"GMB", "SEN", "CPV", "AGO", "GNB"} <= set(found["detail"]["others"])
    assert len(found["detail"]["flipped"]) + len(found["detail"]["others"]) == found["detail"]["countries"] == 25


def test_togo_is_the_clearest_case():
    gap = {row["iso3"]: row["keptOut"] - row["letIn"] for row in FOUND["flipped-hosts"]["detail"]["flipped"]}
    assert max(gap, key=gap.get) == "TGO"
    assert sorted(gap.values())[-2] < gap["TGO"]


def test_the_same_thing_is_rare_in_the_rest_of_the_world():
    detail = FOUND["flipped-hosts-elsewhere"]["detail"]
    # Both shares count every country, also one that lets in everybody or nobody.
    assert detail["countries"] + FOUND["flipped-hosts"]["detail"]["countries"] == len(LATEST["matrix"])
    assert FOUND["flipped-hosts-elsewhere"]["value"] == pytest.approx(
        100 * len(detail["flipped"]) / detail["countries"], abs=0.05
    )
    assert not {"TGO", "BEN", "GHA"} & set(detail["flipped"])


def test_most_of_the_passports_with_the_most_doors_open_none_of_them():
    found, matrix = FOUND["flipped-hosts-closed-to-top"], LATEST["matrix"]
    ranks = metrics.ranks(metrics.scores(matrix))
    flipped = [row["iso3"] for row in FOUND["flipped-hosts"]["detail"]["flipped"]]
    top = [iso3 for iso3 in matrix if ranks[iso3] <= 50]
    opening = [iso3 for iso3 in top if any(matrix[iso3][host] in "FAT" for host in flipped)]
    assert found["value"] == len(top) - len(opening)
    assert found["detail"] == {"passports": len(top), "opening": opening}


def test_most_of_them_offer_an_e_visa_to_most_passports_they_keep_out():
    found, matrix = FOUND["flipped-hosts-with-e-visa"], LATEST["matrix"]
    flipped = [row["iso3"] for row in FOUND["flipped-hosts"]["detail"]["flipped"]]
    hosts = []
    for host in flipped:
        kept_out = [matrix[iso3][host] for iso3 in matrix if matrix[iso3][host] not in "FAT-"]
        if kept_out.count("E") > len(kept_out) / 2:
            hosts.append(host)
    assert found["detail"]["hosts"] == hosts
    assert found["value"] == len(hosts)
    assert "TGO" in hosts


def test_most_doors_there_open_for_african_passports():
    detail = FOUND["flipped-hosts-african"]["detail"]
    flipped = {row["iso3"] for row in FOUND["flipped-hosts"]["detail"]["flipped"]}
    welcomes = metrics.welcomes(LATEST["matrix"])
    assert detail["doors"] == sum(welcomes[iso3] for iso3 in flipped)
    assert detail["african"] < detail["doors"]
