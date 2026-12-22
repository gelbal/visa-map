# ABOUTME: Groups countries by their mutual visa-free ties with the Louvain method.
# ABOUTME: Runs many seeds, keeps the best partition and reports how stable it is.
from collections import Counter
from functools import cache
from itertools import combinations
from math import comb

import networkx as nx

from pipeline import legacy
from pipeline.codes import NO_VISA

SEEDS = 200

# A country that sits with its group in a smaller share of runs than this stands between groups.
LEAST_CONFIDENCE = 0.7

# A group keeps its identity across the years through the anchor country it contains. The first
# anchor found wins, so a small bloc that joins a larger one takes the larger one's identity.
# A label names the UN subregions where at least two thirds of the members are today. It never names
# a reason for the group, and it is shown next to the list of members.
EUROPE = {"Northern Europe", "Southern Europe", "Western Europe", "Eastern Europe"}
AMERICAS = {"Northern America", "Central America", "South America", "Caribbean"}
ASIA = {"Western Asia", "Central Asia", "Southern Asia", "South-Eastern Asia", "Eastern Asia"}
ANCHORS = [
    ("west", "DEU", "Europe and the Americas", EUROPE | AMERICAS),
    (
        "commonwealth",
        "ZAF",
        "Eastern and southern Africa and the Caribbean",
        {"Eastern Africa", "Southern Africa", "Caribbean"},
    ),
    ("eurasia", "RUS", "Asia and Russia", ASIA | {"Eastern Europe"}),
    (
        "west-africa",
        "SEN",
        "West and Central Africa and the Maghreb",
        {"Western Africa", "Middle Africa", "Northern Africa"},
    ),
    ("gulf", "SAU", "Gulf states", {"Western Asia"}),
    ("south-asia", "IND", "India, Nepal and Bhutan", {"Southern Asia"}),
    ("sudan-syria", "SYR", "Sudan and Syria", {"Northern Africa", "Western Asia"}),
]

METHOD = (
    "Countries are linked when each lets the other's citizens in without a visa (visa-free or ETA). "
    "Mutual links stop states that open to everyone from pulling the map together. "
    f"Louvain modularity, resolution 1, {SEEDS} seeded runs; the partition with the highest modularity is kept. "
    "Stability is the mean adjusted Rand index between that partition and all runs. "
    "Confidence is the share of runs in which a country lands with most of its group. "
    "Snapshots hidden behind pandemic closures are left out."
)


def mutual_graph(matrix, ties=NO_VISA):
    graph = nx.Graph()
    graph.add_nodes_from(sorted(matrix))
    for a, b in combinations(sorted(matrix), 2):
        if matrix[a][b] in ties and matrix[b][a] in ties:
            graph.add_edge(a, b)
    return graph


def without_isolates(graph):
    return graph.subgraph([n for n in graph if graph.degree(n) > 0]).copy()


def partitions(graph, seeds=SEEDS, resolution=1):
    return [nx.community.louvain_communities(graph, resolution=resolution, seed=seed) for seed in range(seeds)]


def best_of(graph, runs, resolution=1):
    """(modularity, partition) of the run with the highest modularity."""
    qualities = [nx.community.modularity(graph, run, resolution=resolution) for run in runs]
    return max(qualities), runs[qualities.index(max(qualities))]


def adjusted_rand_index(first, second):
    """1 for identical partitions, about 0 for unrelated ones."""
    group_of = {node: i for i, group in enumerate(second) for node in group}
    size = sum(len(group) for group in first)
    together = sum(comb(n, 2) for group in first for n in Counter(group_of[x] for x in group).values())
    pairs_first = sum(comb(len(group), 2) for group in first)
    pairs_second = sum(comb(len(group), 2) for group in second)
    expected = pairs_first * pairs_second / comb(size, 2)
    return (together - expected) / ((pairs_first + pairs_second) / 2 - expected)


def confidence(group, runs):
    """For each member, the share of runs in which it sits with most of its group."""
    hits = Counter()
    for run in runs:
        home = max(run, key=lambda candidate: len(candidate & group))
        hits.update(home & group)
    return {member: round(hits[member] / len(runs), 2) for member in sorted(group)}


def identify(group):
    return next((key, label) for key, anchor, label, _ in ANCHORS if anchor in group)


def largest_first(groups):
    """Groups of equal size keep the order of ANCHORS, so a tie does not make two groups swap places between years."""
    keys = [key for key, *_ in ANCHORS]
    return sorted(groups, key=lambda g: (-len(g["members"]), keys.index(g["id"])))


def detect(matrix):
    graph = mutual_graph(matrix)
    connected = without_isolates(graph)
    runs = partitions(connected)
    quality, best = best_of(connected, runs)
    groups = []
    for group in best:
        key, label = identify(group)
        groups.append({"id": key, "label": label, "members": sorted(group), "confidence": confidence(group, runs)})
    return {
        "modularity": round(quality, 3),
        "stability": round(sum(adjusted_rand_index(best, run) for run in runs) / len(runs), 2),
        "groups": largest_first(groups),
        "ungrouped": sorted(set(graph) - set(connected)),
    }


def original_graph():
    """The mutual graph over all 232 places in the 2014 file, territories included."""
    names, rows = legacy.repaired_names(), legacy.repaired_rows()
    graph = nx.Graph()
    graph.add_nodes_from(sorted(names))
    position = {name: i for i, name in enumerate(names)}
    for a, b in combinations(sorted(names), 2):
        if rows[a][position[b]] and rows[b][position[a]]:
            graph.add_edge(a, b)
    return graph


@cache
def original_runs():
    """(graph, runs) of this method on the whole 2014 file."""
    graph = original_graph()
    return graph, partitions(graph)


def compare_with_original():
    """Does this method reproduce the groups published in 2014?"""
    published = {}
    for name, community in legacy.original_communities().items():
        published.setdefault(community, set()).add(name)
    published = list(published.values())
    graph, runs = original_runs()
    singletons = {name for group in published if len(group) == 1 for name in group}
    isolates = {name for name in graph if graph.degree(name) == 0}
    return {
        "agreement": round(sum(adjusted_rand_index(published, run) for run in runs) / len(runs), 2),
        "originalSingletons": len(singletons),
        "singletonsExplained": len(singletons & isolates),
    }
