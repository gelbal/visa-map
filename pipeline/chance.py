# ABOUTME: Shuffles open doors at random while every country keeps how many it opens and how many it admits.
# ABOUTME: A pattern that also appears in the shuffled worlds follows from those two counts alone.
import random
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from statistics import mean

from pipeline import groups, metrics
from pipeline.codes import OPEN
from pipeline.report import finding, percent

SHUFFLES = 40
SWAPS_PER_DOOR = 10


def shuffled(matrix, seed):
    """Two open doors trade destinations, again and again, unless a trade would repeat a door or lead home."""
    chooser = random.Random(seed)
    doors = [(p, d) for p, d, code in metrics.corridors(matrix) if code in OPEN]
    taken = set(doors)
    for _ in range(SWAPS_PER_DOOR * len(doors)):
        i, j = chooser.randrange(len(doors)), chooser.randrange(len(doors))
        (a, b), (c, d) = doors[i], doors[j]
        if a != d and c != b and (a, d) not in taken and (c, b) not in taken:
            taken -= {(a, b), (c, d)}
            taken |= {(a, d), (c, b)}
            doors[i], doors[j] = (a, d), (c, b)
    return {p: {d: "-" if p == d else "F" if (p, d) in taken else "R" for d in row} for p, row in matrix.items()}


def measure(matrix, group, largest):
    counts = groups.directions(matrix, group)
    more = groups.favours_more_doors(matrix)
    return {
        "inside": groups.one_way_share(counts["inside"]),
        "between": groups.one_way_share(counts["between"]),
        "favoursLargest": groups.favoured_share(counts, largest),
        "favoursMoreDoors": percent(more["favours"] / more["pairs"]),
    }


def measure_shuffled(matrix, group, largest, seed):
    return measure(shuffled(matrix, seed), group, largest)


def expected(matrix, group, largest):
    """Each measure in every shuffled world, with the groups held as they are."""
    with ProcessPoolExecutor() as pool:
        worlds = list(pool.map(partial(measure_shuffled, matrix, group, largest), range(SHUFFLES)))
    return {key: [world[key] for world in worlds] for key in worlds[0]}


def average(shares):
    return round(mean(shares), 1)


def compute(snapshot, detected):
    matrix, group, largest = snapshot["matrix"], groups.group_of(detected), detected["groups"][0]["id"]
    by_chance = expected(matrix, group, largest)
    counts = groups.directions(matrix, group)

    def share_by_chance(shares):
        unit = "percent of pairs with an open door, average of the shuffled worlds"
        return finding(average(shares), unit, snapshot, lowest=min(shares), highest=max(shares), shuffles=len(shares))

    return {
        "one-way-share-inside-chance": share_by_chance(by_chance["inside"]),
        "one-way-share-between-chance": share_by_chance(by_chance["between"]),
        "one-way-favours-more-doors": finding(
            measure(matrix, group, largest)["favoursMoreDoors"],
            "percent of one-way pairs that open for the passport with more open doors",
            snapshot,
            **groups.favours_more_doors(matrix),
            chance=average(by_chance["favoursMoreDoors"]),
        ),
        "one-way-favours-largest-group": finding(
            groups.favoured_share(counts, largest),
            "percent of one-way pairs between the largest group and another",
            snapshot,
            group=largest,
            favours=counts["favours"][largest],
            pairs=counts["meetings"][largest],
            chance=average(by_chance["favoursLargest"]),
        ),
    }
