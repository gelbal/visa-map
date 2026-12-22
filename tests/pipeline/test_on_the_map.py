# ABOUTME: Checks the finding that compares each country's group with the most common group in its part of the world.
# ABOUTME: Small hand-made groups test the counting, the tie rule and the test for a robust exception.
from pipeline import on_the_map

SUBREGION = {"AAA": "North", "BBB": "North", "CCC": "North", "DDD": "South", "EEE": "South", "FFF": "South"}


def detected(ungrouped=(), **groups):
    """Groups listed largest first, as communities.detect lists them, with full confidence unless it says otherwise."""
    return {
        "groups": [{"id": key, "members": sorted(shares), "confidence": shares} for key, shares in groups.items()],
        "ungrouped": list(ungrouped),
    }


PLACED = detected(west={"AAA": 1.0, "BBB": 1.0, "DDD": 0.9}, eurasia={"CCC": 0.8, "EEE": 1.0, "FFF": 1.0})


def test_each_subregion_has_its_most_common_group():
    assert on_the_map.most_common(PLACED, SUBREGION) == {"North": "west", "South": "eurasia"}


def test_a_country_outside_every_group_does_not_count():
    placed = detected(ungrouped=["AAA", "BBB"], eurasia={"CCC": 1.0, "DDD": 1.0})
    assert on_the_map.most_common(placed, SUBREGION) == {"North": "eurasia", "South": "eurasia"}


def test_in_a_tie_the_group_with_more_members_worldwide_comes_first():
    placed = detected(west={"AAA": 1.0, "DDD": 1.0, "EEE": 1.0}, eurasia={"BBB": 1.0, "FFF": 1.0})
    assert on_the_map.most_common(placed, SUBREGION)["North"] == "west"
    assert on_the_map.ties(placed, SUBREGION) == ["North"]
    assert on_the_map.ties(PLACED, SUBREGION) == []


def test_exceptions_are_in_another_group_than_the_countries_around_them():
    same = {"CCC": "eurasia", "DDD": "west"}
    assert on_the_map.exceptions(PLACED, SUBREGION, [same, same]) == [
        {"iso3": "CCC", "group": "eurasia", "around": "west", "robust": True},
        {"iso3": "DDD", "group": "west", "around": "eurasia", "robust": True},
    ]


def test_an_exception_is_robust_only_with_confidence_and_the_same_group_at_every_resolution():
    unsure = detected(west={"AAA": 1.0, "BBB": 1.0}, eurasia={"CCC": 0.69})
    here = {"CCC": "eurasia"}

    def robust(placed, elsewhere):
        [exception] = on_the_map.exceptions(placed, SUBREGION, elsewhere)
        return exception["robust"]

    sure = detected(west={"AAA": 1.0, "BBB": 1.0}, eurasia={"CCC": 0.7})
    assert robust(sure, [here, here])
    assert not robust(unsure, [here, here])
    assert not robust(sure, [here, {"CCC": "west"}])
    assert not robust(sure, [{"CCC": None}, here])


def test_a_group_is_known_by_its_anchor_and_a_group_without_one_is_not_known():
    assert on_the_map.identities([{"DEU", "FRA"}, {"THA", "RUS"}, {"KOR", "NRU"}]) == {
        "DEU": "west",
        "FRA": "west",
        "THA": "eurasia",
        "RUS": "eurasia",
        "KOR": None,
        "NRU": None,
    }
