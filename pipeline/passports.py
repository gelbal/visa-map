# ABOUTME: Builds the per-passport table: doors out, doors in, how each relation splits, and the yearly series.
# ABOUTME: The series counts visa-free and ETA only, the one measure that means the same since 2018.
from collections import Counter

from pipeline import metrics
from pipeline.codes import NO_VISA, OPEN

RELATIONS = ("both", "onlyOut", "onlyIn", "neither")


def relation(matrix, passport, other):
    """How the door between two countries stands, seen from the passport's side."""
    out, back = matrix[passport][other] in OPEN, matrix[other][passport] in OPEN
    if out and back:
        return "both"
    if out:
        return "onlyOut"
    return "onlyIn" if back else "neither"


def count_relations(matrix, passport):
    relations = [relation(matrix, passport, other) for other in matrix if other != passport]
    return {name: relations.count(name) for name in RELATIONS}


def table(snapshots):
    latest = snapshots[-1]["matrix"]
    compared = [s for s in snapshots if s["comparable"]["visaFree"]]
    doors, welcomes = metrics.scores(latest), metrics.welcomes(latest)
    ranks = metrics.ranks(doors)
    holders = Counter(ranks.values())
    no_visa = [metrics.scores(s["matrix"], NO_VISA) for s in compared]
    return {
        "snapshot": snapshots[-1]["id"],
        "series": [s["id"] for s in compared],
        "passports": {
            iso3: {
                "rank": ranks[iso3],
                "rankSharedWith": holders[ranks[iso3]] - 1,
                "out": doors[iso3],
                "in": welcomes[iso3],
                **count_relations(latest, iso3),
                "noVisa": [counts[iso3] for counts in no_visa],
            }
            for iso3 in sorted(latest)
        },
    }
