# ABOUTME: Measures how far the original 2014 file disagrees with January 2018 and explains the largest differences.
# ABOUTME: The disagreement is mostly definitions and errors, so 2014 levels are never compared with later ones.
import json

from pipeline import fetch, legacy, metrics
from pipeline.codes import NO_VISA
from pipeline.report import finding, percent

EXPLAINED = fetch.ROOT / "data" / "legacy-differences.json"


def pairs(original, later):
    """(destination, open in 2014, open later) for every corridor known in both."""
    for passport, destination, code in metrics.corridors(original):
        if later[passport][destination] != "?":
            yield destination, code == legacy.MARKED_OPEN, later[passport][destination] in NO_VISA


def disagreement(original, later):
    compared = list(pairs(original, later))
    only_2014 = sum(before and not after for _, before, after in compared)
    only_2018 = sum(after and not before for _, before, after in compared)
    return {
        "compared": len(compared),
        "bothOpen": sum(before and after for _, before, after in compared),
        "onlyIn2014": only_2014,
        "onlyIn2018": only_2018,
        "share": 100 * (only_2014 + only_2018) / len(compared),
    }


def spearman(first, second):
    """Rank correlation: 1 for the same order, -1 for the reverse."""
    ranks_first, ranks_second = mean_ranks(first), mean_ranks(second)
    middle = (len(first) + 1) / 2
    products = sum((ranks_first[k] - middle) * (ranks_second[k] - middle) for k in first)
    spread = [sum((r - middle) ** 2 for r in ranks.values()) for ranks in (ranks_first, ranks_second)]
    return products / (spread[0] * spread[1]) ** 0.5


def mean_ranks(values):
    ordered = sorted(values.values())
    return {key: ordered.index(value) + (ordered.count(value) + 1) / 2 for key, value in values.items()}


def rank_agreement(original, later):
    known = {p: row for p, row in original.items() if set(row.values()) > {"-", "?"}}
    before = {p: sum(code == legacy.MARKED_OPEN for code in row.values()) for p, row in known.items()}
    after = metrics.scores(later, NO_VISA)
    return spearman(before, {p: after[p] for p in before})


def explained_differences(original, later):
    differences = [destination for destination, before, after in pairs(original, later) if before != after]
    return [{**row, "corridors": differences.count(row["iso3"])} for row in json.loads(EXPLAINED.read_text())]


def compute(snapshots):
    first = snapshots[1]
    original = legacy.load_matrix(sorted(first["matrix"]))
    counts = disagreement(original, first["matrix"])
    explained = explained_differences(original, first["matrix"])
    total = counts["onlyIn2014"] + counts["onlyIn2018"]
    causes = {
        cause: percent(sum(r["corridors"] for r in explained if r["cause"] == cause) / total)
        for cause in ("definition", "error", "policy")
    }
    return {
        "legacy-disagreement": finding(
            round(counts["share"], 1),
            "percent of corridors, the 2014 file against 2018",
            first,
            **{key: value for key, value in counts.items() if key != "share"},
            rankAgreement=round(rank_agreement(original, first["matrix"]), 2),
            explained=explained,
            explainedPercentByCause=causes,
        )
    }
