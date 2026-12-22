# ABOUTME: Counts over one matrix: passport scores, welcomes, shares, reciprocity and people-pairs.
# ABOUTME: Unknown corridors and a country's own citizens never enter a count.
from itertools import combinations

from pipeline.codes import CLOSED, OPEN


def corridors(matrix):
    """Every known (passport, destination, code) between two different countries."""
    return ((p, d, code) for p, row in matrix.items() for d, code in row.items() if code not in "-?")


def scores(matrix, codes=OPEN):
    return {p: sum(code in codes for code in row.values()) for p, row in matrix.items()}


def welcomes(matrix, codes=OPEN):
    return {d: sum(row[d] in codes for row in matrix.values()) for d in matrix}


def ranks(values):
    """1 is the highest value. Equal values share a rank and the next rank is skipped."""
    ordered = sorted(values.values(), reverse=True)
    return {key: ordered.index(value) + 1 for key, value in values.items()}


def share(matrix, codes=OPEN):
    known = [code for _, _, code in corridors(matrix)]
    return sum(code in codes for code in known) / len(known)


def pair_kind(there, back, codes=OPEN):
    return {2: "mutual", 1: "oneWay", 0: "closed"}[(there in codes) + (back in codes)]


def reciprocity(matrix, codes=OPEN):
    counts = {"mutual": 0, "oneWay": 0, "closed": 0}
    for a, b in combinations(sorted(matrix), 2):
        there, back = matrix[a][b], matrix[b][a]
        if "?" not in (there, back):
            counts[pair_kind(there, back, codes)] += 1
    return counts


def people_pairs_needing_a_visa(matrix, population):
    """Pick two people from different countries. How often does the first need a visa to visit the second?"""
    closed = known = 0
    for passport, destination, code in corridors(matrix):
        pairs = population[passport] * population[destination]
        known += pairs
        if code in CLOSED:
            closed += pairs
    return closed / known


def middle_key(values, weights):
    """Line everyone up by value, lowest first. This is the key of the person in the middle."""
    middle = sum(weights[key] for key in values) / 2
    reached = 0
    for key in sorted(values, key=lambda k: (values[k], k)):
        reached += weights[key]
        if reached >= middle:
            return key


def weighted_median(values, weights):
    return values[middle_key(values, weights)]
