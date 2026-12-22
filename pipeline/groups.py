# ABOUTME: Findings about the community groups: how doors run inside and between them, and how robust that is.
# ABOUTME: Only pairs with at least one open door count, and only countries that belong to a group.
from collections import Counter
from itertools import combinations

import networkx as nx

from pipeline import communities, metrics
from pipeline.codes import NO_VISA, OPEN
from pipeline.report import finding, percent

UNGROUPED = "ungrouped"
MIDDLE_EAST = [
    "ARE",
    "BHR",
    "EGY",
    "IRN",
    "IRQ",
    "ISR",
    "JOR",
    "KWT",
    "LBN",
    "OMN",
    "PSE",
    "QAT",
    "SAU",
    "SYR",
    "TUR",
    "YEM",
]

ARRIVAL_LINKS = frozenset("FTA")

# How finely the method splits, and which rules count as a link. The first entry is the one the site uses.
SETTINGS = [
    (1.0, NO_VISA),
    (0.8, NO_VISA),
    (0.9, NO_VISA),
    (1.1, NO_VISA),
    (1.2, NO_VISA),
    (1.4, NO_VISA),
    (1.0, frozenset("F")),
    (1.0, ARRIVAL_LINKS),
]
ROBUSTNESS_SEEDS = 50
SHUFFLES = 5


def group_of(detected):
    return {member: group["id"] for group in detected["groups"] for member in group["members"]}


def directions(matrix, group, codes=OPEN):
    """Mutual and one-way pairs inside and between groups, and whose citizens a one-way door lets in."""
    counts = {"inside": {"mutual": 0, "oneWay": 0}, "between": {"mutual": 0, "oneWay": 0}}
    favours, meetings = Counter(), Counter()
    for a, b in combinations(sorted(group), 2):
        there, back = matrix[a][b] in codes, matrix[b][a] in codes
        if not (there or back):
            continue
        place = "inside" if group[a] == group[b] else "between"
        counts[place]["mutual" if there and back else "oneWay"] += 1
        if place == "between" and there != back:
            favours[group[a] if there else group[b]] += 1
            meetings.update([group[a], group[b]])
    return {**counts, "favours": dict(favours), "meetings": dict(meetings)}


def one_way_share(pairs):
    return percent(pairs["oneWay"] / sum(pairs.values()))


def favoured_share(counts, group):
    """Of the one-way pairs between this group and another, the percent that let this group's citizens in."""
    return percent(counts["favours"][group] / counts["meetings"][group])


def favours_more_doors(matrix):
    """One-way pairs that open for the passport with more open doors. Passports with equal counts are ties."""
    doors = metrics.scores(matrix)
    counts = {"favours": 0, "pairs": 0, "ties": 0}
    for a, b in combinations(sorted(matrix), 2):
        there, back = matrix[a][b] in OPEN, matrix[b][a] in OPEN
        if there == back:
            continue
        if doors[a] == doors[b]:
            counts["ties"] += 1
            continue
        counts["pairs"] += 1
        counts["favours"] += there == (doors[a] > doors[b])
    return counts


def door_shares(matrix, blocks):
    """For each group of passports (row) and of destinations (column), the percent of doors that are open."""

    def share(passports, destinations):
        codes = [matrix[p][d] for p in passports for d in destinations if p != d]
        return percent(sum(code in OPEN for code in codes) / len(codes))

    return [[share(rows, columns) for columns in blocks.values()] for rows in blocks.values()]


def reading_order(matrix, detected):
    """Group by group, largest first, then by open doors, with countries outside every group at the end."""
    doors = metrics.scores(matrix)
    blocks = [group["members"] for group in detected["groups"]] + [detected["ungrouped"]]
    return [iso3 for block in blocks for iso3 in sorted(block, key=lambda c: (-doors[c], c))]


def robustness(matrix):
    """The direction of doors under other settings of the method."""
    return [variant(matrix, resolution, ties) for resolution, ties in SETTINGS]


def variant(matrix, resolution, ties):
    graph = communities.without_isolates(communities.mutual_graph(matrix, ties))
    runs = communities.partitions(graph, ROBUSTNESS_SEEDS, resolution)
    _, best = communities.best_of(graph, runs, resolution)
    group = {member: i for i, members in enumerate(best) for member in members}
    counts = directions(matrix, group)
    germany = group["DEU"]
    return {
        "resolution": resolution,
        "links": "".join(sorted(ties)),
        "groupSizes": sorted((len(members) for members in best), reverse=True),
        "oneWayInside": one_way_share(counts["inside"]),
        "oneWayBetween": one_way_share(counts["between"]),
        "favoursGermanysGroup": favoured_share(counts, germany),
    }


def shuffled_modularities(matrix):
    """The best modularity after rewiring the links at random while every country keeps its number of links."""
    graph = communities.without_isolates(communities.mutual_graph(matrix))
    links = graph.number_of_edges()
    results = []
    for seed in range(SHUFFLES):
        shuffled = nx.double_edge_swap(graph.copy(), nswap=5 * links, max_tries=100 * links, seed=seed)
        quality, _ = communities.best_of(shuffled, communities.partitions(shuffled, seeds=10))
        results.append(round(quality, 3))
    return results


def groups_with_arrival_links(matrix):
    graph = communities.without_isolates(communities.mutual_graph(matrix, ARRIVAL_LINKS))
    _, best = communities.best_of(graph, communities.partitions(graph))
    return [sorted(members) for members in sorted(best, key=lambda g: (-len(g), min(g)))]


def place(countries, detected):
    group = group_of(detected)
    return {iso3: group.get(iso3, UNGROUPED) for iso3 in countries}


def compute(snapshots, detected_by_snapshot):
    latest = snapshots[-1]
    matrix, detected = latest["matrix"], detected_by_snapshot[latest["id"]]
    group = group_of(detected)
    counts = directions(matrix, group)
    largest = detected["groups"][0]["id"]
    blocks = {**{g["id"]: g["members"] for g in detected["groups"]}, UNGROUPED: detected["ungrouped"]}
    shares = door_shares(matrix, blocks)
    others = [m for key, members in blocks.items() if key not in (largest, UNGROUPED) for m in members]
    from_largest, to_largest = (
        door_shares(matrix, {"largest": blocks[largest], "others": others})[row][1 - row] for row in (0, 1)
    )
    variants = robustness(matrix)
    arrival_groups = groups_with_arrival_links(matrix)
    middle_east = {key: place(MIDDLE_EAST, d) for key, d in detected_by_snapshot.items()}
    agreement = communities.compare_with_original()
    return {
        "group-count": finding(
            len(detected["groups"]),
            "groups",
            latest,
            sizes={g["id"]: len(g["members"]) for g in detected["groups"]},
            betweenGroups=[
                iso3
                for g in detected["groups"]
                for iso3, share in g["confidence"].items()
                if share < communities.LEAST_CONFIDENCE
            ],
        ),
        "ungrouped-count": finding(len(detected["ungrouped"]), "countries", latest, countries=detected["ungrouped"]),
        "one-way-share-inside": finding(
            one_way_share(counts["inside"]), "percent of pairs with an open door", latest, **counts["inside"]
        ),
        "one-way-share-between": finding(
            one_way_share(counts["between"]), "percent of pairs with an open door", latest, **counts["between"]
        ),
        "group-door-shares": finding(
            from_largest,
            "percent of doors open from the largest group to the other groups",
            latest,
            back=to_largest,
            groups=list(blocks),
            shares=shares,
        ),
        "group-robustness": finding(
            min(v["oneWayBetween"] for v in variants),
            "percent, lowest one-way share between groups in any setting",
            latest,
            settings=len(SETTINGS),
            runs=ROBUSTNESS_SEEDS,
            variants=variants,
        ),
        "method-runs": finding(communities.SEEDS, "runs", latest),
        "method-confidence-cutoff": finding(communities.LEAST_CONFIDENCE, "share of runs", latest),
        "group-strength": finding(
            detected["modularity"],
            "modularity",
            latest,
            stability=detected["stability"],
            shuffled=shuffled_modularities(matrix),
        ),
        "groups-with-arrival-links": finding(len(arrival_groups), "groups", latest, groups=arrival_groups),
        "middle-east-groups": finding(
            len(set(middle_east[latest["id"]].values()) - {UNGROUPED}), "groups", latest, groupOf=middle_east
        ),
        "original-groups-reproduced": finding(
            agreement["agreement"], "agreement, 1 is identical", snapshots[0], **agreement
        ),
    }
