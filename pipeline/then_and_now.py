# ABOUTME: Compares the groups of 2014 with today's and finds the dated rule changes that moved a country.
# ABOUTME: A change moved a country only if taking that change back today returns it to its group of 2014.
from concurrent.futures import ProcessPoolExecutor

import networkx as nx

from pipeline import communities, groups, reconstruction
from pipeline.codes import NO_VISA
from pipeline.report import finding

# The resolution the site uses, with one step to each side. A higher one gives more and smaller groups.
RESOLUTIONS = [0.9, 1.0, 1.1]


def homes(detected):
    """{iso3: (group id, confidence)}, where a country outside every group has no confidence."""
    placed = {iso3: (g["id"], share) for g in detected["groups"] for iso3, share in g["confidence"].items()}
    return placed | {iso3: (groups.UNGROUPED, None) for iso3 in detected["ungrouped"]}


def moves(then, now):
    before, after = homes(then), homes(now)
    return [
        {
            "iso3": iso3,
            "from": before[iso3][0],
            "to": after[iso3][0],
            "fromConfidence": before[iso3][1],
            "toConfidence": after[iso3][1],
        }
        for iso3 in sorted(before)
        if before[iso3][0] != after[iso3][0]
    ]


def is_sure(confidence):
    """A country without a single link is outside every group in every run."""
    return confidence is None or confidence >= communities.LEAST_CONFIDENCE


def is_certain(iso3, before, after, checks, changed):
    """Whether "moved" or "stayed" holds for a country under every check.

    It is placed with confidence in both years, every other reading of 2014 puts it in the same group,
    and every setting of the method gives the same answer. `before`, `after` and `checks` are homes,
    and `changed` holds the countries that change group at each setting.
    """
    group, confidence = before[iso3]
    moved = group != after[iso3][0]
    return (
        is_sure(confidence)
        and is_sure(after[iso3][1])
        and all(check[iso3][0] == group for check in checks)
        and all((iso3 in countries) == moved for countries in changed)
    )


def split(matrix, resolution):
    """The best split at this resolution. Countries without a link are in no group."""
    graph = communities.without_isolates(communities.mutual_graph(matrix))
    return communities.best_of(graph, communities.partitions(graph, resolution=resolution), resolution)[1]


def changed_between(then, now, countries):
    """Countries whose group in one split does not continue as their group in the other.

    Groups are matched one to one so that matched groups share as many members as possible.
    A group without a match is a group of its own, and so is standing outside every group.
    """
    shared = nx.Graph()
    for i, old in enumerate(then):
        for j, new in enumerate(now):
            if old & new:
                shared.add_edge(("then", i), ("now", j), weight=len(old & new))
    pairs = [dict(pair) for pair in nx.max_weight_matching(shared)]
    continues = {(pair["then"], pair["now"]) for pair in pairs} | {(None, None)}

    def index(groups, iso3):
        return next((i for i, members in enumerate(groups) if iso3 in members), None)

    return {iso3 for iso3 in countries if (index(then, iso3), index(now, iso3)) not in continues}


def touching(iso3, changes):
    return [c for c in changes if iso3 in c["passports"] or iso3 in c["destinations"]]


def take_back(matrix, change):
    """The matrix without one change. A route that has another kind of rule by now is left alone."""
    still_holds = [
        (p, d) for p, d in reconstruction.routes(change) if (matrix[p][d] in NO_VISA) == (change["code"] in NO_VISA)
    ]
    return reconstruction.replace(matrix, {route: change["codeBefore"] for route in still_holds})


def with_own_rules_of(then, now, iso3):
    """Today's matrix, except that this country admits and is admitted as it was then."""
    others = [other for other in now if other != iso3]
    own = {(iso3, other): then[iso3][other] for other in others}
    return reconstruction.replace(now, own | {(other, iso3): then[other][iso3] for other in others})


def homes_of(matrix):
    return {iso3: group for iso3, (group, _) in homes(communities.detect(matrix)).items()}


def detect_other_readings(matrix):
    """The groups of 2014 under each other reading of the evidence."""
    with ProcessPoolExecutor() as pool:
        return list(pool.map(communities.detect, reconstruction.other_readings(matrix)))


def changed_at_each_setting(then, now):
    """{resolution: countries in another group} for the rules of two years."""
    with ProcessPoolExecutor() as pool:
        before = pool.map(split, [then] * len(RESOLUTIONS), RESOLUTIONS)
        after = pool.map(split, [now] * len(RESOLUTIONS), RESOLUTIONS)
        return {r: changed_between(old, new, sorted(now)) for r, old, new in zip(RESOLUTIONS, before, after)}


def compute(snapshots, detected_by_snapshot, checks):
    then, now = snapshots[0], snapshots[-1]
    changes = reconstruction.load()
    first, latest = detected_by_snapshot[then["id"]], detected_by_snapshot[now["id"]]
    moved = moves(first, latest)
    changed = changed_at_each_setting(then["matrix"], now["matrix"])
    evidence = (homes(first), homes(latest), [homes(check) for check in checks], changed.values())
    close_calls = [iso3 for iso3 in sorted(now["matrix"]) if not is_certain(iso3, *evidence)]
    candidates = {c["id"]: c for move in moved for c in touching(move["iso3"], changes)}
    with ProcessPoolExecutor() as pool:
        without = dict(zip(candidates, pool.map(homes_of, [take_back(now["matrix"], c) for c in candidates.values()])))
        own = pool.map(homes_of, [with_own_rules_of(then["matrix"], now["matrix"], m["iso3"]) for m in moved])
        own = {move["iso3"]: group[move["iso3"]] for move, group in zip(moved, own)}

    def explain(move):
        iso3 = move["iso3"]
        return {
            **move,
            "robust": iso3 not in close_calls,
            "ownRules": own[iso3] == move["from"],
            "drivenBy": [c["id"] for c in touching(iso3, changes) if without[c["id"]][iso3] == move["from"]],
        }

    explained = [explain(move) for move in moved]
    cited = {key for move in explained for key in move["drivenBy"]}
    return {
        "groups-then-and-now": finding(
            len(moved),
            "countries in another group than in 2014",
            now,
            compared=len(now["matrix"]),
            stayed=len(now["matrix"]) - len(moved),
            moved=explained,
            closeCalls=close_calls,
            perSetting={str(resolution): len(countries) for resolution, countries in changed.items()},
            changes=[describe(c) for c in changes if c["id"] in cited],
        )
    }


def describe(change):
    return {key: change[key] for key in ("id", "effective", "destinations", "passports", "sourceTitle", "sourceUrl")}
