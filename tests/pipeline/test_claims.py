# ABOUTME: Checks the guards that stop the build when a headline of the story is no longer true.
# ABOUTME: Each claim must hold for the built findings and fail when its numbers are turned around.
import copy
import json

import pytest

from pipeline import claims, fetch

FINDINGS = json.loads((fetch.ROOT / "public" / "data" / "findings.json").read_text())


def test_every_claim_holds():
    claims.check(FINDINGS)


@pytest.mark.parametrize(
    "key, value",
    [
        ("one-way-share-between", 49.0),
        ("one-way-share-inside", 99.0),
        ("one-way-share-inside", 40.0),
        ("one-way-share-inside-chance", 25.0),
        ("one-way-favours-more-doors", 50.0),
        ("people-below-median-passport", 50.0),
        ("most-open-destination-tie", 1),
        ("one-way-pairs", 30.0),
        ("group-count", 12),
        ("scattered-group-2014", 1),
        ("groups-then-and-now", 0),
        ("groups-then-and-now", 120),
        ("open-hosts-below-median", 40.0),
    ],
)
def test_a_claim_that_stops_being_true_stops_the_build(key, value):
    broken = copy.deepcopy(FINDINGS)
    broken[key]["value"] = value
    with pytest.raises(ValueError, match="no longer true"):
        claims.check(broken)
