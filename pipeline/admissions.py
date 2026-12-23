# ABOUTME: Findings about who is let in: the doors that the Schengen countries open together, and places that turn the ranking round.
# ABOUTME: Compares the passports a country lets in with the ones it keeps out, by how many doors each of them opens.
from statistics import median_low

from pipeline import metrics
from pipeline.codes import OPEN
from pipeline.countries import SCHENGEN
from pipeline.report import finding, percent

MANY_DOORS = 100
TOP_PASSPORTS = 50
E_VISA = "E"
WEST_AND_CENTRAL_AFRICA = {"Western Africa", "Middle Africa"}


def split_by_doors(matrix, places):
    """Passports from outside `places` that open all of the doors there, some of them or none."""
    split = {"all": [], "some": [], "none": []}
    for passport in sorted(set(matrix) - set(places)):
        opened = sum(matrix[passport][place] in OPEN for place in places)
        split["all" if opened == len(places) else "some" if opened else "none"].append(passport)
    return split


def halfway_doors(matrix, destination):
    """How many doors half of the passports let in open, or fewer, and the same for those kept out. None without two sides."""
    doors = metrics.scores(matrix)
    others = [passport for passport in matrix if passport != destination]
    let_in = [doors[p] for p in others if matrix[p][destination] in OPEN]
    kept_out = [doors[p] for p in others if matrix[p][destination] not in OPEN]
    if not let_in or not kept_out:
        return None
    return {"letIn": median_low(let_in), "keptOut": median_low(kept_out)}


def flipped_among(matrix, destinations):
    """Destinations that let in passports with fewer doors than those they keep out, the widest gap first."""
    welcomes = metrics.welcomes(matrix)
    rows = [
        {"iso3": iso3, "in": welcomes[iso3], **sides} for iso3 in destinations if (sides := halfway_doors(matrix, iso3))
    ]
    flipped = [row for row in rows if row["letIn"] < row["keptOut"]]
    return sorted(flipped, key=lambda row: (row["letIn"] - row["keptOut"], row["iso3"]))


def offers_e_visa(matrix, destination):
    """Whether most of the passports that a destination keeps out can apply for a visa online."""
    kept_out = [row[destination] for p, row in matrix.items() if p != destination and row[destination] not in OPEN]
    return kept_out.count(E_VISA) > len(kept_out) / 2


def schengen_findings(latest):
    matrix = latest["matrix"]
    doors = metrics.scores(matrix)
    split = split_by_doors(matrix, SCHENGEN)
    with_schengen = [*SCHENGEN, *split["all"]]
    many = [passport for passport in doors if doors[passport] > MANY_DOORS]
    without = sorted(set(many) - set(with_schengen))
    elsewhere = metrics.scores(
        {p: {d: code for d, code in row.items() if d not in SCHENGEN} for p, row in matrix.items()}
    )
    halfway = {
        "withSchengen": median_low(elsewhere[p] for p in with_schengen),
        "without": median_low(elsewhere[p] for p in split["none"]),
    }
    return {
        "schengen-doors": finding(
            len(SCHENGEN),
            "destinations",
            latest,
            members=SCHENGEN,
            opensAll=split["all"],
            opensNone=split["none"],
            halfway={
                "withSchengen": median_low(doors[p] for p in with_schengen),
                "without": median_low(doors[p] for p in split["none"]),
            },
        ),
        "schengen-split-passports": finding(len(split["some"]), "passports", latest, passports=split["some"]),
        "many-doors-with-schengen": finding(
            percent(1 - len(without) / len(many)),
            "percent of the passports with many doors",
            latest,
            moreThan=MANY_DOORS,
            passports=len(many),
            withSchengen=len(many) - len(without),
            without=without,
        ),
        "gap-beyond-schengen": finding(
            halfway["withSchengen"] - halfway["without"], "destinations outside Schengen", latest, **halfway
        ),
    }


def flipped_findings(latest, table):
    matrix = latest["matrix"]
    region = {c["iso3"]: c["region"] for c in table}
    here = [c["iso3"] for c in table if c["subregion"] in WEST_AND_CENTRAL_AFRICA]
    elsewhere = [iso3 for iso3 in matrix if iso3 not in here]
    flipped = flipped_among(matrix, here)
    hosts = [row["iso3"] for row in flipped]
    flipped_elsewhere = flipped_among(matrix, elsewhere)
    let_in = [p for p, d, code in metrics.corridors(matrix) if d in hosts and code in OPEN]
    ranks = metrics.ranks(metrics.scores(matrix))
    top = [passport for passport in matrix if ranks[passport] <= TOP_PASSPORTS]
    opening = [passport for passport in top if any(matrix[passport][host] in OPEN for host in hosts)]
    with_e_visa = [host for host in hosts if offers_e_visa(matrix, host)]
    african = sum(region[passport] == "Africa" for passport in let_in)
    return {
        "flipped-hosts": finding(
            percent(len(flipped) / len(here)),
            "percent of the countries in West and Central Africa",
            latest,
            flipped=flipped,
            others=[iso3 for iso3 in here if iso3 not in hosts],
            countries=len(here),
        ),
        "flipped-hosts-elsewhere": finding(
            percent(len(flipped_elsewhere) / len(elsewhere)),
            "percent of the other countries",
            latest,
            flipped=[row["iso3"] for row in flipped_elsewhere],
            countries=len(elsewhere),
        ),
        "flipped-hosts-closed-to-top": finding(
            len(top) - len(opening), "of the top passports", latest, passports=len(top), opening=opening
        ),
        "flipped-hosts-with-e-visa": finding(len(with_e_visa), "destinations", latest, hosts=with_e_visa),
        "flipped-hosts-african": finding(
            percent(african / len(let_in)),
            "percent of the open doors there",
            latest,
            african=african,
            doors=len(let_in),
        ),
    }


def compute(latest, table):
    return {**schengen_findings(latest), **flipped_findings(latest, table)}
