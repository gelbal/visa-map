# ABOUTME: Writes the JSON files described in docs/data-contract.md and checks the story's claims first.
# ABOUTME: Output depends only on data/raw and the repository, so every build gives the same bytes.
import json
from collections import Counter
from concurrent.futures import ProcessPoolExecutor

from pipeline import claims, communities, corrections, countries, fetch, findings, groups, passports, snapshots
from pipeline.codes import CATEGORIES

PUBLIC_DIR = fetch.ROOT / "public" / "data"

# When more than this share of corridors is shut by the pandemic, the usual ties cannot be seen.
MAX_PANDEMIC_SHARE = 0.05


def meta(series):
    return {
        # The date of the newest data, not of the build, so that rebuilding changes nothing.
        "generatedAt": series[-1]["date"],
        "latestSnapshot": series[-1]["id"],
        "snapshots": [describe(s) for s in series],
        "categories": CATEGORIES,
    }


def describe(snapshot):
    source = snapshot["source"]
    described = {
        "id": snapshot["id"],
        "date": snapshot["date"],
        "source": source["publisher"],
        "sourceUrl": source["url"],
        "license": source["license"],
        "comparableWithLatest": snapshot["comparable"]["opensDoor"],
        "comparable": snapshot["comparable"],
        "pandemic": not shows_normal_rules(snapshot),
        "note": snapshot["note"],
    }
    if "commit" in source:
        described["sourceCommit"] = source["commit"]
    for key in ("correctedCorridors", "reconstructed"):
        if key in snapshot:
            described[key] = snapshot[key]
    return described


def matrices(series, order):
    return {
        "order": order,
        "snapshots": {s["id"]: ["".join(s["matrix"][p][d] for d in order) for p in order] for s in series},
    }


def shows_normal_rules(snapshot):
    codes = [code for row in snapshot["matrix"].values() for code in row.values()]
    return codes.count("C") / len(codes) < MAX_PANDEMIC_SHARE


def detect_groups(series):
    """{snapshot id: groups}. Snapshots are independent, so they run side by side."""
    shown = [s for s in series if shows_normal_rules(s)]
    with ProcessPoolExecutor() as pool:
        detected = pool.map(communities.detect, [s["matrix"] for s in shown])
        return dict(zip([s["id"] for s in shown], detected))


def community_file(series, detected, table):
    region = {c["iso3"]: c["region"] for c in table}
    matrix = {s["id"]: s["matrix"] for s in series}

    def describe_groups(found):
        return [{**g, "makeup": dict(Counter(region[m] for m in g["members"]).most_common())} for g in found]

    return {
        "method": communities.METHOD,
        "snapshots": {
            key: {
                **found,
                "groups": describe_groups(found["groups"]),
                "order": groups.reading_order(matrix[key], found),
            }
            for key, found in detected.items()
        },
    }


def write(directory, name, content):
    text = json.dumps(content, ensure_ascii=False, separators=(",", ":"))
    (directory / name).write_text(text + "\n")


def build(directory=PUBLIC_DIR):
    series = snapshots.load()
    order = sorted(series[-1]["matrix"])
    table = countries.load(order)
    detected = detect_groups(series)
    computed = findings.compute(series, table, detected)
    claims.check(computed)
    write(directory, "meta.json", meta(series))
    write(directory, "countries.json", table)
    write(directory, "matrices.json", matrices(series, order))
    write(directory, "communities.json", community_file(series, detected, table))
    write(directory, "passports.json", passports.table(series))
    write(directory, "corrections.json", corrections.load())
    write(directory, "findings.json", computed)
