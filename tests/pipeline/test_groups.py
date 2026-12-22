# ABOUTME: Checks the findings about groups: how doors run inside and between them, labels and robustness.
# ABOUTME: Small hand-made matrices test the counting; the latest snapshot tests the claims.
import pytest

from pipeline import communities, countries, groups, snapshots

LATEST = snapshots.load()[-1]
MATRIX = LATEST["matrix"]
TABLE = countries.load(sorted(MATRIX))


@pytest.fixture(scope="module")
def detected():
    return communities.detect(MATRIX)


def small_matrix():
    return {
        "AAA": {"AAA": "-", "BBB": "F", "CCC": "F", "DDD": "R"},
        "BBB": {"AAA": "F", "BBB": "-", "CCC": "R", "DDD": "R"},
        "CCC": {"AAA": "R", "BBB": "R", "CCC": "-", "DDD": "A"},
        "DDD": {"AAA": "R", "BBB": "R", "CCC": "R", "DDD": "-"},
    }


def test_directions_are_counted_inside_and_between_groups():
    counts = groups.directions(small_matrix(), {"AAA": "x", "BBB": "x", "CCC": "y", "DDD": "y"})
    assert counts["inside"] == {"mutual": 1, "oneWay": 1}
    assert counts["between"] == {"mutual": 0, "oneWay": 1}
    # A may enter C but not the other way round, so the door favours x.
    assert counts["favours"] == {"x": 1}


def test_one_way_doors_are_counted_for_the_passport_with_more_doors_and_ties_are_left_out():
    # One-way: A into C, and C into D. A opens 2 doors, C opens 1, D none, B 1.
    assert groups.favours_more_doors(small_matrix()) == {"favours": 2, "pairs": 2, "ties": 0}
    tied = {"AAA": {"AAA": "-", "BBB": "F", "CCC": "R"}, "BBB": {"AAA": "R", "BBB": "-", "CCC": "F"}}
    tied["CCC"] = {"AAA": "R", "BBB": "R", "CCC": "-"}
    assert groups.favours_more_doors(tied) == {"favours": 1, "pairs": 1, "ties": 1}


def test_door_shares_run_from_passport_group_to_destination_group():
    shares = groups.door_shares(small_matrix(), {"x": ["AAA", "BBB"], "y": ["CCC", "DDD"]})
    assert shares == [[100.0, 25.0], [0.0, 50.0]]


def test_labels_name_the_regions_of_at_least_two_thirds_of_the_members(detected):
    subregion = {c["iso3"]: c["subregion"] for c in TABLE}
    covered = {key: regions for key, _, _, regions in communities.ANCHORS}
    for group in detected["groups"]:
        named = [m for m in group["members"] if subregion[m] in covered[group["id"]]]
        assert len(named) / len(group["members"]) >= 2 / 3, group["label"]


def test_reading_order_lists_every_country_once_by_group_and_then_by_doors(detected):
    order = groups.reading_order(MATRIX, detected)
    assert sorted(order) == sorted(MATRIX)
    first = detected["groups"][0]["members"]
    assert set(order[: len(first)]) == set(first)
    assert set(order[-len(detected["ungrouped"]) :]) == set(detected["ungrouped"])


def test_the_thesis_survives_other_settings(detected):
    variants = groups.robustness(MATRIX)
    assert len(variants) >= 6
    for variant in variants:
        assert variant["oneWayBetween"] > 50 > variant["oneWayInside"], variant
        assert variant["favoursGermanysGroup"] > 50, variant


def test_the_groups_are_far_stronger_than_in_a_shuffled_network(detected):
    shuffled = groups.shuffled_modularities(MATRIX)
    assert len(shuffled) == groups.SHUFFLES
    assert max(shuffled) < detected["modularity"] / 2
