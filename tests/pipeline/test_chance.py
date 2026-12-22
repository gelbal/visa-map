# ABOUTME: Checks the shuffle that shows which group patterns would appear by chance.
# ABOUTME: Every shuffled world must keep how many doors each country opens and how many it admits.
import pytest

from pipeline import chance, communities, groups, metrics, snapshots
from pipeline.codes import OPEN

MATRIX = snapshots.load()[-1]["matrix"]
SHUFFLED = chance.shuffled(MATRIX, seed=1)


@pytest.fixture(scope="module")
def result():
    return chance.expected(MATRIX, groups.group_of(communities.detect(MATRIX)), "west")


def test_a_shuffle_keeps_the_doors_each_country_opens_and_admits():
    assert metrics.scores(SHUFFLED) == metrics.scores(MATRIX)
    assert metrics.welcomes(SHUFFLED) == metrics.welcomes(MATRIX)


def test_a_shuffle_moves_most_doors_that_can_move():
    openings = {(p, d) for p, d, code in metrics.corridors(MATRIX) if code in OPEN}
    moved = {(p, d) for p, d, code in metrics.corridors(SHUFFLED) if code in OPEN} - openings
    assert len(moved) > len(openings) / 5


def test_the_same_seed_gives_the_same_world_and_another_seed_a_different_one():
    assert chance.shuffled(MATRIX, seed=1) == SHUFFLED
    assert chance.shuffled(MATRIX, seed=2) != SHUFFLED


def test_two_way_doors_inside_groups_go_beyond_chance_but_the_rest_does_not(result):
    assert len(result["inside"]) == chance.SHUFFLES
    assert min(result["inside"]) > 40
    assert 60 < min(result["between"]) <= max(result["between"]) < 72
    assert min(result["favoursLargest"]) > 80
