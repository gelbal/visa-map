# ABOUTME: Checks the community graph and algorithm, first on tiny graphs and then on real snapshots.
# ABOUTME: Includes the test that the method reproduces the communities published in 2014.
import pytest

from pipeline import communities, legacy, passport_index

ORDER = sorted(passport_index.read_snapshot("2026-02-17"))
SNAPSHOTS = passport_index.load_all()


@pytest.fixture(scope="module")
def result_2026():
    return communities.detect(SNAPSHOTS["2026-02-17"])


def test_only_mutual_visa_free_ties_become_edges():
    matrix = {
        "AAA": {"AAA": "-", "BBB": "F", "CCC": "F"},
        "BBB": {"AAA": "T", "BBB": "-", "CCC": "A"},
        "CCC": {"AAA": "R", "BBB": "A", "CCC": "-"},
    }
    assert set(communities.mutual_graph(matrix).edges) == {("AAA", "BBB")}


def test_adjusted_rand_index_is_one_for_the_same_partition_and_near_zero_for_a_split_across_it():
    assert communities.adjusted_rand_index([{1, 2}, {3, 4}], [{3, 4}, {1, 2}]) == 1
    assert communities.adjusted_rand_index([{1, 2}, {3, 4}], [{1, 3}, {2, 4}]) < 0


def test_every_country_is_in_one_group_or_ungrouped(result_2026):
    placed = [c for g in result_2026["groups"] for c in g["members"]] + result_2026["ungrouped"]
    assert sorted(placed) == ORDER


def test_detection_is_deterministic(result_2026):
    assert communities.detect(SNAPSHOTS["2026-02-17"]) == result_2026


def test_countries_without_a_mutual_tie_are_ungrouped(result_2026):
    graph = communities.mutual_graph(SNAPSHOTS["2026-02-17"])
    assert result_2026["ungrouped"] == sorted(c for c in ORDER if graph.degree(c) == 0)


def test_groups_are_listed_largest_first_and_equal_ones_in_a_fixed_order():
    places = ["AGO", "DEU", "FRA", "IND", "RUS", "THA", "TUR", "ZAF"]
    pairs = [{"AGO", "ZAF"}, {"DEU", "FRA"}, {"RUS", "THA"}, {"RUS", "TUR"}, {"THA", "TUR"}]
    matrix = {p: {d: "-" if p == d else "F" if {p, d} in pairs else "R" for d in places} for p in places}
    assert [g["id"] for g in communities.detect(matrix)["groups"]] == ["eurasia", "west", "commonwealth"]


def test_the_method_reproduces_the_communities_published_in_2014():
    check = communities.compare_with_original()
    assert check["agreement"] > 0.85
    assert check["singletonsExplained"] == 33
    assert check["originalSingletons"] == 35
    assert legacy.original_communities()["Turkey"] == legacy.original_communities()["Chile"]
