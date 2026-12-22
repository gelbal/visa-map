# ABOUTME: Checks where the eleven countries of the scattered 2014 group stand, then and now.
# ABOUTME: The eleven members must be the group that was published in 2014.
import pytest

from pipeline import communities, legacy, scattered, snapshots, then_and_now

SERIES = snapshots.load()
ENDS = [SERIES[0], SERIES[-1]]


@pytest.fixture(scope="module")
def detected():
    return {s["id"]: communities.detect(s["matrix"]) for s in ENDS}


@pytest.fixture(scope="module")
def found(detected):
    return scattered.compute(ENDS, detected, [detected["2014"]])["scattered-group-2014"]


def test_the_eleven_are_a_group_published_in_2014():
    iso3, published = legacy.iso3_by_name(), legacy.original_communities()
    group = {iso3[name] for name, community in published.items() if community == published["Turkey"]}
    assert group == set(scattered.MEMBERS)


def test_a_pair_is_two_way_when_both_let_the_other_in():
    matrix = {
        "TUR": {"TUR": "-", "THA": "F", "ALB": "A"},
        "THA": {"TUR": "F", "THA": "-", "ALB": "F"},
        "ALB": {"TUR": "F", "THA": "R", "ALB": "-"},
    }
    assert scattered.two_way(matrix) == 1


def test_both_years_give_every_member_a_group_and_a_confidence(found, detected):
    for reading, snapshot in ((found["detail"]["in2014"], ENDS[0]), (found["detail"], ENDS[1])):
        homes = then_and_now.homes(detected[snapshot["id"]])
        assert {m: (reading["groupOf"][m], reading["confidence"][m]) for m in scattered.MEMBERS} == {
            m: homes[m] for m in scattered.MEMBERS
        }
        assert reading["twoWay"] == scattered.two_way(snapshot["matrix"]) <= found["detail"]["pairs"] == 55


def test_the_value_is_the_number_of_groups_that_hold_the_eleven_today(found):
    assert found["value"] == len(set(found["detail"]["groupOf"].values()))


def test_the_pairs_that_opened_and_closed_explain_the_change_in_the_count(found):
    detail = found["detail"]
    assert detail["in2014"]["twoWay"] + len(detail["opened"]) - len(detail["closed"]) == detail["twoWay"]
    then, now = ENDS[0]["matrix"], ENDS[1]["matrix"]
    for pairs, before in ((detail["opened"], False), (detail["closed"], True)):
        for a, b in pairs:
            assert a < b and {a, b} <= set(scattered.MEMBERS)
            assert communities.mutual_graph(then).has_edge(a, b) is before
            assert communities.mutual_graph(now).has_edge(a, b) is not before


def test_the_parts_are_the_sizes_of_the_groups_the_eleven_fall_into():
    everyone = {m: 1.0 for m in scattered.MEMBERS}
    together = {"groups": [{"id": "west", "confidence": everyone}], "ungrouped": []}
    assert scattered.parts(together) == [11]
    west = {m: 1.0 for m in scattered.MEMBERS[:6]}
    eurasia = {m: 1.0 for m in scattered.MEMBERS[6:9]}
    apart = {
        "groups": [{"id": "eurasia", "confidence": eurasia}, {"id": "west", "confidence": west}],
        "ungrouped": scattered.MEMBERS[9:],
    }
    assert scattered.parts(apart) == [6, 3, 1, 1]


def test_each_other_reading_of_2014_says_how_the_eleven_split(found, detected):
    in_groups = found["detail"]["in2014"]["groupOf"].values()
    sizes = sorted((list(in_groups).count(g) for g in set(in_groups)), reverse=True)
    assert found["detail"]["inOtherReadings"] == [scattered.parts(detected["2014"])] == [sizes]
