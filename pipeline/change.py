# ABOUTME: Findings that compare years: who gained and lost, which destinations moved, and the pandemic.
# ABOUTME: Counts visa-free and ETA only, and separates destinations whose rule changed for many at once.
from pipeline import metrics
from pipeline.codes import CATEGORIES, NO_VISA
from pipeline.report import finding, percent

# A destination that changed for more than this share of passports is listed apart, because the
# source may only have filed the same rule under another name.
WHOLESALE_SHARE = 1 / 3


# The source files Hong Kong, Macao and Taiwan under visa-free for China. Their residents enter the
# mainland on permits that China issues to them, so they do not show whether China opened to others.
MAINLAND_PERMITS = {"HKG", "MAC", "TWN"}


def compared(snapshots):
    return [s for s in snapshots if s["comparable"]["visaFree"]]


def destination_changes(snapshots):
    series = compared(snapshots)
    welcomes = [metrics.welcomes(s["matrix"], NO_VISA) for s in series]
    return [
        {
            "iso3": iso3,
            "first": welcomes[0][iso3],
            "last": welcomes[-1][iso3],
            "change": welcomes[-1][iso3] - welcomes[0][iso3],
            "series": [counts[iso3] for counts in welcomes],
        }
        for iso3 in sorted(welcomes[0])
    ]


def wholesale_destinations(snapshots):
    changes = destination_changes(snapshots)
    limit = WHOLESALE_SHARE * len(changes)
    return sorted((c for c in changes if abs(c["change"]) > limit), key=lambda c: -c["change"])


def passport_changes(snapshots):
    series = compared(snapshots)
    first, last = series[0]["matrix"], series[-1]["matrix"]
    wholesale = {d["iso3"] for d in wholesale_destinations(snapshots)}

    def count(matrix, passport, skipped=frozenset()):
        return sum(code in NO_VISA for destination, code in matrix[passport].items() if destination not in skipped)

    return [
        {
            "iso3": iso3,
            "first": count(first, iso3),
            "last": count(last, iso3),
            "change": count(last, iso3) - count(first, iso3),
            "changeWithoutWholesale": count(last, iso3, wholesale) - count(first, iso3, wholesale),
        }
        for iso3 in sorted(last)
    ]


def china_opening(snapshots):
    """How many passports China admits without a visa, for each snapshot that can be compared."""
    return [
        sum(row["CHN"] in NO_VISA for passport, row in s["matrix"].items() if passport not in MAINLAND_PERMITS)
        for s in compared(snapshots)
    ]


def closed_series(snapshots):
    """The percent of corridors shut by the pandemic, and the destinations shut to every passport."""
    rows = []
    for snapshot in snapshots:
        codes = [code for _, _, code in metrics.corridors(snapshot["matrix"])]
        if "C" not in codes:
            continue
        closed = metrics.welcomes(snapshot["matrix"], "C")
        rows.append(
            {
                "snapshot": snapshot["id"],
                "value": percent(codes.count("C") / len(codes)),
                "closedToAll": sorted(d for d, count in closed.items() if count >= len(closed) - 1),
            }
        )
    return rows


def rule_mix(snapshot):
    codes = [code for _, _, code in metrics.corridors(snapshot["matrix"])]
    present = [c["code"] for c in CATEGORIES if c["code"] in set(codes)]
    return {"snapshot": snapshot["id"], "shares": {code: percent(codes.count(code) / len(codes)) for code in present}}


def compute(snapshots):
    latest = snapshots[-1]
    passports = sorted(passport_changes(snapshots), key=lambda r: (-r["change"], r["iso3"]))
    china = china_opening(snapshots)
    wholesale = wholesale_destinations(snapshots)
    pandemic = closed_series(snapshots)
    mix = [rule_mix(s) for s in snapshots if s["comparable"]["opensDoor"]]
    skipped = {d["iso3"] for d in wholesale}
    steady = {
        s["id"]: percent(
            metrics.share(
                {p: {d: c for d, c in row.items() if d not in skipped} for p, row in s["matrix"].items()}, NO_VISA
            )
        )
        for s in compared(snapshots)
    }
    since = compared(snapshots)[0]["id"]
    return {
        "biggest-climber": finding(
            passports[0]["change"], "destinations, visa-free or ETA", latest, since=since, ranking=passports[:20]
        ),
        "biggest-faller": finding(
            passports[-1]["change"], "destinations, visa-free or ETA", latest, since=since, ranking=passports[:-13:-1]
        ),
        "passports-that-lost": finding(
            sum(row["change"] < 0 for row in passports),
            "passports",
            latest,
            since=since,
            passports=[row["iso3"] for row in passports if row["change"] < 0],
        ),
        "china-opening": finding(
            china[-1],
            "passports, visa-free or ETA",
            latest,
            since=since,
            series=china,
            without=sorted(MAINLAND_PERMITS),
            snapshots=[s["id"] for s in compared(snapshots)],
            out=[metrics.scores(s["matrix"], NO_VISA)["CHN"] for s in compared(snapshots)],
        ),
        "wholesale-destinations": finding(
            len(wholesale),
            "destinations",
            latest,
            since=since,
            destinations=wholesale,
            noVisaShareWithoutThem=[{"snapshot": key, "value": value} for key, value in steady.items()],
        ),
        "pandemic-closure": finding(
            max(row["value"] for row in pandemic),
            "percent of corridors",
            next(s for s in snapshots if s["id"] == max(pandemic, key=lambda r: r["value"])["snapshot"]),
            series=pandemic,
        ),
        "rule-mix": finding(mix[-1]["shares"]["R"], "percent of corridors that need a full visa", latest, series=mix),
    }
