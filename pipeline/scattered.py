# ABOUTME: What became of the eleven scattered countries that formed one group in the 2014 visualisation.
# ABOUTME: Places them, and counts the two-way doors among them, under the rules of 2014 and of today.
from collections import Counter
from math import comb

from pipeline import communities, groups, then_and_now
from pipeline.report import finding

MEMBERS = ["ALB", "BIH", "BOL", "CHL", "ISR", "MKD", "MNE", "PHL", "SRB", "THA", "TUR"]


def two_way_pairs(matrix):
    """Pairs of members that let each other's citizens in without a visa."""
    return {tuple(sorted(pair)) for pair in communities.mutual_graph(matrix).subgraph(MEMBERS).edges()}


def two_way(matrix):
    return len(two_way_pairs(matrix))


def reading(snapshot, detected):
    homes = then_and_now.homes(detected)
    return {
        "groupOf": {iso3: homes[iso3][0] for iso3 in MEMBERS},
        "confidence": {iso3: homes[iso3][1] for iso3 in MEMBERS},
        "twoWay": two_way(snapshot["matrix"]),
    }


def parts(detected):
    """Sizes of the parts the eleven fall into, largest first. One outside every group is a part of its own."""
    homes = then_and_now.homes(detected)
    sizes = Counter(homes[iso3][0] for iso3 in MEMBERS)
    alone = sizes.pop(groups.UNGROUPED, 0)
    return sorted(sizes.values(), reverse=True) + [1] * alone


def compute(snapshots, detected_by_snapshot, other_readings):
    """other_readings are the groups of 2014 under each other reading of the evidence."""
    then, now = (reading(s, detected_by_snapshot[s["id"]]) for s in (snapshots[0], snapshots[-1]))
    before, after = (two_way_pairs(s["matrix"]) for s in (snapshots[0], snapshots[-1]))
    return {
        "scattered-group-2014": finding(
            len(set(now["groupOf"].values()) - {groups.UNGROUPED}),
            "groups",
            snapshots[-1],
            pairs=comb(len(MEMBERS), 2),
            **now,
            in2014=then,
            opened=sorted(after - before),
            closed=sorted(before - after),
            inOtherReadings=[parts(detected) for detected in other_readings],
        )
    }
