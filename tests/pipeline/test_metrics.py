# ABOUTME: Checks the counting rules on a tiny matrix that can be verified by hand.
# ABOUTME: Codes: F, A and T open the door; E, R and N do not; ? is left out.
import pytest

from pipeline import metrics

MATRIX = {
    "AAA": {"AAA": "-", "BBB": "F", "CCC": "A", "DDD": "E"},
    "BBB": {"AAA": "T", "BBB": "-", "CCC": "R", "DDD": "N"},
    "CCC": {"AAA": "R", "BBB": "R", "CCC": "-", "DDD": "F"},
    "DDD": {"AAA": "?", "BBB": "F", "CCC": "F", "DDD": "-"},
}


def test_score_counts_destinations_that_open_the_door():
    assert metrics.scores(MATRIX) == {"AAA": 2, "BBB": 1, "CCC": 1, "DDD": 2}


def test_welcome_counts_passports_that_a_destination_admits():
    assert metrics.welcomes(MATRIX) == {"AAA": 1, "BBB": 2, "CCC": 2, "DDD": 1}


def test_rank_shares_a_place_between_equal_scores():
    assert metrics.ranks({"AAA": 5, "BBB": 5, "CCC": 3}) == {"AAA": 1, "BBB": 1, "CCC": 3}


def test_share_leaves_unknown_corridors_out():
    assert metrics.share(MATRIX) == pytest.approx(6 / 11)


def test_reciprocity_splits_every_known_pair_three_ways():
    assert metrics.reciprocity(MATRIX) == {"mutual": 2, "oneWay": 2, "closed": 1}


def test_people_pairs_weight_each_corridor_by_both_populations():
    population = {"AAA": 1, "BBB": 1, "CCC": 1, "DDD": 10}
    closed = (10) + (1 + 10) + (1 + 1)
    known = (1 + 1 + 10) + (1 + 1 + 10) + (1 + 1 + 10) + (10 + 10)
    assert metrics.people_pairs_needing_a_visa(MATRIX, population) == pytest.approx(closed / known)


def test_weighted_median_is_the_passport_of_the_middle_person():
    assert metrics.weighted_median({"AAA": 100, "BBB": 50, "CCC": 1}, {"AAA": 1, "BBB": 1, "CCC": 5}) == 1
