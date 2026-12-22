# ABOUTME: Computes every number the story cites, keyed by a stable id.
# ABOUTME: Counts over the latest snapshot live here; groups, change and comparability have their own modules.
from collections import Counter
from statistics import median

from pipeline import (
    chance,
    change,
    comparability,
    corrections,
    countries,
    groups,
    metrics,
    passports,
    scattered,
    then_and_now,
)
from pipeline.codes import NO_VISA, OPEN
from pipeline.report import finding, percent, ranking

SMALL_PLACE = 1_500_000
MOST_WELCOMING = 30
TOP_PASSPORTS = 50
EU = [
    "AUT",
    "BEL",
    "BGR",
    "HRV",
    "CYP",
    "CZE",
    "DNK",
    "EST",
    "FIN",
    "FRA",
    "DEU",
    "GRC",
    "HUN",
    "IRL",
    "ITA",
    "LVA",
    "LTU",
    "LUX",
    "MLT",
    "NLD",
    "POL",
    "PRT",
    "ROU",
    "SVK",
    "SVN",
    "ESP",
    "SWE",
]
DEFINITIONS = {
    "visa-free": frozenset("F"),
    "visa-free, ETA": NO_VISA,
    "visa-free, ETA, on arrival": frozenset("FTA"),
    "visa-free, ETA, on arrival, e-visa": frozenset("FTAE"),
}


def passport_findings(snapshots, population):
    latest = snapshots[-1]
    scores = metrics.scores(latest["matrix"])
    order = ranking(scores)
    top, bottom = order[0], order[-1]
    middle = median(scores.values())
    below = [iso3 for iso3, score in scores.items() if score < middle]
    small_places = sorted(
        d for d, code in latest["matrix"][bottom["iso3"]].items() if code in OPEN and population[d] < SMALL_PLACE
    )
    series = [spread(s) for s in snapshots if s["comparable"]["opensDoor"]]
    return {
        "passport-count": finding(len(scores), "passports", latest),
        "top-passport": finding(top["value"], "destinations", latest, ranking=order[:20]),
        "bottom-passport": finding(bottom["value"], "destinations", latest, ranking=order[-20:]),
        "passport-gap": finding(top["value"] - bottom["value"], "destinations", latest, series=series),
        "bottom-passport-small-places": finding(
            len(small_places), "destinations", latest, below=SMALL_PLACE, destinations=small_places
        ),
        "median-passport": finding(middle, "destinations", latest, series=series),
        "typical-person-passport": finding(
            metrics.weighted_median(scores, population),
            "destinations",
            latest,
            passport=metrics.middle_key(scores, population),
            populationFromOlderSource=countries.WITHOUT_WORLD_BANK,
        ),
        "people-below-median-passport": finding(
            percent(sum(population[p] for p in below) / sum(population.values())),
            "percent of the world's people",
            latest,
            passports=len(below),
        ),
    }


def spread(snapshot):
    order = ranking(metrics.scores(snapshot["matrix"]))
    top, bottom = order[0]["value"], order[-1]["value"]
    return {
        "snapshot": snapshot["id"],
        "top": top,
        "topPassports": [r["iso3"] for r in order if r["value"] == top],
        "median": median(r["value"] for r in order),
        "bottom": bottom,
        "bottomPassports": [r["iso3"] for r in order if r["value"] == bottom],
        "gap": top - bottom,
    }


def openness_findings(snapshots, population):
    latest = snapshots[-1]
    doors = [s for s in snapshots if s["comparable"]["opensDoor"]]
    visa_free = [s for s in snapshots if s["comparable"]["visaFree"]]
    return {
        "open-share": finding(
            percent(metrics.share(latest["matrix"])),
            "percent of corridors",
            latest,
            series=[{"snapshot": s["id"], "value": percent(metrics.share(s["matrix"]))} for s in doors],
        ),
        "no-visa-share": finding(
            percent(metrics.share(latest["matrix"], NO_VISA)),
            "percent of corridors",
            latest,
            series=[{"snapshot": s["id"], "value": percent(metrics.share(s["matrix"], NO_VISA))} for s in visa_free],
        ),
        "people-pairs-needing-a-visa": finding(
            percent(metrics.people_pairs_needing_a_visa(latest["matrix"], population)),
            "percent of people-pairs",
            latest,
        ),
    }


def destination_findings(snapshots):
    latest = snapshots[-1]
    doors, welcomes = metrics.scores(latest["matrix"]), metrics.welcomes(latest["matrix"])
    order = ranking(welcomes)
    most, least = order[0]["value"], order[-1]["value"]
    hosts = [row["iso3"] for row in order if row["value"] >= order[MOST_WELCOMING - 1]["value"]]
    below = [iso3 for iso3 in hosts if doors[iso3] < median(doors.values())]
    tie = [row["iso3"] for row in order if row["value"] == most]
    return {
        "most-open-destination": finding(most, "passports", latest, ranking=order[:30]),
        "most-open-destination-tie": finding(
            len(tie), "destinations", latest, destinations=[{"iso3": d, "out": doors[d], "in": most} for d in tie]
        ),
        "most-closed-destination": finding(
            least, "passports", latest, ranking=order[-20:], tie=[r["iso3"] for r in order if r["value"] == least]
        ),
        "open-hosts-below-median": finding(
            percent(len(below) / len(hosts)),
            "percent of the most welcoming destinations",
            latest,
            hosts=hosts,
            below=below,
        ),
        **balance_findings(latest, doors, welcomes),
    }


def balance_findings(latest, doors, welcomes):
    """Who admits far more passports than its own passport opens doors, and the reverse."""
    balance = ranking({iso3: welcomes[iso3] - doors[iso3] for iso3 in doors})
    ranks = metrics.ranks(doors)
    top = [iso3 for iso3 in doors if ranks[iso3] <= TOP_PASSPORTS]
    open_hosts = [iso3 for iso3 in top if welcomes[iso3] > len(doors) / 2]
    rows = [
        {"iso3": r["iso3"], "out": doors[r["iso3"]], "in": welcomes[r["iso3"]], "balance": r["value"]} for r in balance
    ]
    return {
        "admits-many-opens-few": finding(
            rows[0]["balance"], "passports admitted minus doors opened", latest, ranking=rows[:15]
        ),
        "opens-many-admits-few": finding(
            rows[-1]["balance"], "passports admitted minus doors opened", latest, ranking=rows[:-16:-1]
        ),
        "top-passports-that-admit-most": finding(
            percent(len(open_hosts) / len(top)),
            "percent of the top passports",
            latest,
            admitting=open_hosts,
            passports=len(top),
        ),
        "doors-against-welcomes": finding(
            round(comparability.spearman(doors, welcomes), 2), "rank correlation, -1 to 1", latest
        ),
    }


def reciprocity_findings(snapshots):
    latest = snapshots[-1]
    counts = metrics.reciprocity(latest["matrix"])
    return {
        "one-way-pairs": finding(
            percent(counts["oneWay"] / sum(counts.values())), "percent of country pairs", latest, **counts
        )
    }


def region_findings(snapshots, table):
    """Doors between continents, and how much of their visa list the EU countries share."""
    latest = snapshots[-1]
    regions = sorted({c["region"] for c in table})
    blocks = {region: [c["iso3"] for c in table if c["region"] == region] for region in regions}
    shares = groups.door_shares(latest["matrix"], blocks)
    africa, europe = regions.index("Africa"), regions.index("Europe")
    outsiders = [p for p in latest["matrix"] if p not in EU]
    agreed = sum(len({latest["matrix"][p][d] in NO_VISA for d in EU}) == 1 for p in outsiders)
    return {
        "region-doors": finding(
            shares[africa][europe],
            "percent of doors in Europe open to African passports",
            latest,
            back=shares[europe][africa],
            regions=regions,
            shares=shares,
        ),
        "eu-shared-list": finding(
            percent(agreed / len(outsiders)),
            "percent of outside passports that all 27 EU members treat alike",
            latest,
            alike=agreed,
            passports=len(outsiders),
        ),
    }


def definition_findings(snapshots, population, group):
    """The headline results again, with a door defined more narrowly and more widely."""
    latest = snapshots[-1]
    rows = [
        describe_definition(latest["matrix"], name, codes, population, group) for name, codes in DEFINITIONS.items()
    ]
    holds = sum(r["oneWayBetween"] > max(50, r["oneWayInside"]) and r["peopleBelowMedian"] > 50 for r in rows)
    return {
        "definition-sensitivity": finding(holds, "of 4 definitions support the main claims", latest, definitions=rows)
    }


def describe_definition(matrix, name, codes, population, group):
    order = ranking(metrics.scores(matrix, codes))
    middle = median(r["value"] for r in order)
    pairs = metrics.reciprocity(matrix, codes)
    counts = groups.directions(matrix, group, codes)
    below = sum(population[r["iso3"]] for r in order if r["value"] < middle)
    return {
        "definition": name,
        "codes": "".join(sorted(codes)),
        "openShare": percent(metrics.share(matrix, codes)),
        "top": order[0]["value"],
        "topPassports": [r["iso3"] for r in order if r["rank"] == 1],
        "median": middle,
        "bottom": order[-1]["value"],
        "bottomPassports": [r["iso3"] for r in order if r["value"] == order[-1]["value"]],
        "oneWayPairs": percent(pairs["oneWay"] / sum(pairs.values())),
        "oneWayInside": groups.one_way_share(counts["inside"]),
        "oneWayBetween": groups.one_way_share(counts["between"]),
        "peopleBelowMedian": percent(below / sum(population.values())),
    }


def turkiye_findings(snapshots, group):
    latest = snapshots[-1]
    matrix = latest["matrix"]
    others = [iso3 for iso3 in sorted(matrix) if iso3 != "TUR"]
    relations = {
        name: [iso3 for iso3 in others if passports.relation(matrix, "TUR", iso3) == name]
        for name in passports.RELATIONS
    }
    series = []
    for snapshot in change.compared(snapshots):
        counts = metrics.scores(snapshot["matrix"], NO_VISA)
        series.append({"snapshot": snapshot["id"], "noVisa": counts["TUR"], "rank": metrics.ranks(counts)["TUR"]})
    return {
        "turkiye": finding(
            metrics.scores(matrix)["TUR"],
            "destinations",
            latest,
            rank=metrics.ranks(metrics.scores(matrix))["TUR"],
            relations=relations,
            series=series,
            onlyInByGroup=Counter(group.get(iso3, groups.UNGROUPED) for iso3 in relations["onlyIn"]),
            onlyOutByGroup=Counter(group.get(iso3, groups.UNGROUPED) for iso3 in relations["onlyOut"]),
        )
    }


def correction_findings(snapshots):
    raw, latest = snapshots[-2], snapshots[-1]
    changed = [
        (raw["matrix"][p][d] in OPEN, code in OPEN)
        for p, d, code in metrics.corridors(latest["matrix"])
        if raw["matrix"][p][d] != code
    ]
    return {
        "corrected-corridors": finding(
            latest["correctedCorridors"],
            "corridors",
            latest,
            corridors=len(list(metrics.corridors(latest["matrix"]))),
            opened=changed.count((False, True)),
            closed=changed.count((True, False)),
            baseDate=raw["date"],
            inForceOnBaseDate=corrections.corridors_in_force_on(raw["date"]),
            checkedUntil=latest["date"],
        )
    }


def compute(snapshots, table, detected_by_snapshot):
    population = {c["iso3"]: c["population"] for c in table}
    group = groups.group_of(detected_by_snapshot[snapshots[-1]["id"]])
    other_readings = then_and_now.detect_other_readings(snapshots[0]["matrix"])
    return {
        **passport_findings(snapshots, population),
        **openness_findings(snapshots, population),
        **destination_findings(snapshots),
        **reciprocity_findings(snapshots),
        **region_findings(snapshots, table),
        **groups.compute(snapshots, detected_by_snapshot),
        **scattered.compute(snapshots, detected_by_snapshot, other_readings),
        **then_and_now.compute(snapshots, detected_by_snapshot, other_readings),
        **chance.compute(snapshots[-1], detected_by_snapshot[snapshots[-1]["id"]]),
        **change.compute(snapshots),
        **definition_findings(snapshots, population, group),
        **turkiye_findings(snapshots, group),
        **comparability.compute(snapshots),
        **correction_findings(snapshots),
    }
