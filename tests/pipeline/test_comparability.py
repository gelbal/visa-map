# ABOUTME: Checks how far the original 2014 file disagrees with 2018 and why, so that no false trend is claimed.
# ABOUTME: The causes in data/legacy-differences.json must match what the two matrices show.
from pipeline import comparability, legacy, passport_index

FIRST = passport_index.load_all()["2018-01-09"]
LEGACY = legacy.load_matrix(sorted(FIRST))


def test_disagreement_counts_only_corridors_known_in_both_years():
    counts = comparability.disagreement(LEGACY, FIRST)
    assert counts["compared"] == 198 * 197
    assert counts["onlyIn2014"] + counts["onlyIn2018"] == round(counts["share"] * counts["compared"] / 100)


def test_ranks_agree_far_better_than_levels():
    assert comparability.rank_agreement(LEGACY, FIRST) > 0.95


def test_the_explained_destinations_really_differ_and_cover_a_third_of_the_disagreement():
    explained = comparability.explained_differences(LEGACY, FIRST)
    assert all(row["corridors"] >= 80 for row in explained)
    assert {row["cause"] for row in explained} == {"definition", "error", "policy"}
    total = comparability.disagreement(LEGACY, FIRST)
    assert sum(r["corridors"] for r in explained) > (total["onlyIn2014"] + total["onlyIn2018"]) / 3


def test_spearman_is_one_for_the_same_order_and_minus_one_for_the_reverse():
    assert comparability.spearman({"a": 1, "b": 2, "c": 3}, {"a": 10, "b": 20, "c": 30}) == 1
    assert comparability.spearman({"a": 1, "b": 2, "c": 3}, {"a": 3, "b": 2, "c": 1}) == -1
