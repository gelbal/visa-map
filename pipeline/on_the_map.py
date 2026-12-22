# ABOUTME: Finds how many countries are in the group that is most common in their UN subregion, and lists the others.
# ABOUTME: Countries outside every group are left out, both from the share and from the count of each subregion.
from collections import Counter
from concurrent.futures import ProcessPoolExecutor

from pipeline import communities, groups
from pipeline.report import finding, percent

# One step to each side of the resolution the site uses. A higher one gives more and smaller groups.
OTHER_RESOLUTIONS = [0.9, 1.1]


def groups_by_subregion(detected, subregion):
    """{subregion: {group id: members}}, with the largest group of the world first."""
    counts = {}
    for group in detected["groups"]:
        for iso3 in group["members"]:
            counts.setdefault(subregion[iso3], Counter())[group["id"]] += 1
    return counts


def most_common(detected, subregion):
    """{subregion: group id}. In a tie the group with more members worldwide comes first, as in the list of groups."""
    return {place: max(counts, key=counts.get) for place, counts in groups_by_subregion(detected, subregion).items()}


def ties(detected, subregion):
    """Subregions where two or more groups share first place."""
    counted = groups_by_subregion(detected, subregion)
    return sorted(place for place, counts in counted.items() if list(counts.values()).count(max(counts.values())) > 1)


def exceptions(detected, subregion, elsewhere):
    """Countries in another group than the most common one around them.

    One is robust when it is placed with confidence and has the same group in `elsewhere`, the groups
    that the other resolutions give.
    """
    around = most_common(detected, subregion)
    listed = [
        {
            "iso3": iso3,
            "group": group["id"],
            "around": around[subregion[iso3]],
            "robust": confidence >= communities.LEAST_CONFIDENCE
            and all(placed[iso3] == group["id"] for placed in elsewhere),
        }
        for group in detected["groups"]
        for iso3, confidence in group["confidence"].items()
        if group["id"] != around[subregion[iso3]]
    ]
    return sorted(listed, key=lambda exception: exception["iso3"])


def identities(partition):
    """{iso3: group id}, known by the anchor country in the group, or None in a group without one."""
    return {
        iso3: next((key for key, anchor, *_ in communities.ANCHORS if anchor in members), None)
        for members in partition
        for iso3 in members
    }


def identities_at(matrix, resolution):
    graph = communities.without_isolates(communities.mutual_graph(matrix))
    _, best = communities.best_of(graph, communities.partitions(graph, resolution=resolution), resolution)
    return identities(best)


def compute(snapshot, detected, table):
    subregion = {country["iso3"]: country["subregion"] for country in table}
    with ProcessPoolExecutor() as pool:
        elsewhere = list(pool.map(identities_at, [snapshot["matrix"]] * len(OTHER_RESOLUTIONS), OTHER_RESOLUTIONS))
    listed = exceptions(detected, subregion, elsewhere)
    countries = len(groups.group_of(detected))
    alike = countries - len(listed)
    return {
        "groups-on-the-map": finding(
            percent(alike / countries),
            "percent of the countries in a group",
            snapshot,
            alike=alike,
            countries=countries,
            exceptions=listed,
            ties=ties(detected, subregion),
        )
    }
