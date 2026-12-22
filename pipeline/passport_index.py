# ABOUTME: Reads the passport-index snapshots, which changed their labels three times since 2018.
# ABOUTME: Returns one matrix per date, {passport: {destination: code}}, with a single meaning per code.
import csv
import io
import json

from pipeline import fetch

PREFIX = "passport-index-"
ETA_RULES = json.loads((fetch.ROOT / "data" / "eta-rules.json").read_text())

# Until September 2019 the files used 2 for an ETA and 1 for "on arrival", which included e-visas.
NUMERIC_2018 = {"3": "F", "2": "T", "1": "V", "0": "R", "-1": "-"}
# From October 2019 to May 2020 the labels 1 and 2 were swapped. US ESTA and Egyptian visas on
# arrival show it: neither rule changed, both labels did.
NUMERIC_2020 = {"3": "F", "1": "T", "2": "V", "0": "R", "-1": "-"}
# From November 2020 the files use words, and any other number is a count of visa-free days.
WORDS = {
    "visa free": "F",
    "visa on arrival": "A",
    "eta": "T",
    "EVW": "T",
    "e-visa": "E",
    "visa required": "R",
    "no admission": "N",
    "covid ban": "C",
    "-1": "-",
}


def to_code(value, date):
    if date < "2019-10":
        return NUMERIC_2018[value]
    if date < "2020-11":
        return NUMERIC_2020[value]
    return "F" if value.isdigit() else WORDS[value]


def read_snapshot(date):
    header, *rows = csv.reader(io.StringIO(fetch.read_raw(PREFIX + date)))
    return {
        passport: {destination: to_code(value, date) for destination, value in zip(header[1:], values)}
        for passport, *values in rows
    }


def recode_e_visas_filed_as_etas(matrix):
    """A few destinations call their e-visa an ETA. Applicants are vetted as for any e-visa."""
    for row in matrix.values():
        for destination in ETA_RULES["notAnEta"]:
            if row[destination] == "T":
                row[destination] = "E"


def recode_permits_that_need_another_visa(matrix):
    """A permit for people who hold a third country's visa is not open to the passport on its own."""
    for destination, permit in ETA_RULES["needsAnotherVisa"].items():
        for passport in permit["passports"]:
            if matrix[passport][destination] in ("T", "E"):
                matrix[passport][destination] = "R"


def recode_etas_filed_as_e_visas(matrix, date, eta_corridors):
    """From November 2020 to 2 January 2025 the source had no ETA label and filed ETAs under e-visa."""
    for passport, destination in eta_corridors:
        scheme = ETA_RULES["schemes"].get(destination)
        if scheme and scheme["since"] <= date and matrix[passport][destination] == "E":
            matrix[passport][destination] = "T"


def corridors_with(matrix, code):
    return {(p, d) for p, row in matrix.items() for d, c in row.items() if c == code}


def load_all():
    dates = [s["date"] for s in fetch.load_manifest() if s["id"].startswith(PREFIX)]
    snapshots = {date: read_snapshot(date) for date in dates}
    eta_corridors = corridors_with(snapshots["2020-01-13"], "T") | corridors_with(snapshots["2025-01-12"], "T")
    for date, matrix in snapshots.items():
        recode_e_visas_filed_as_etas(matrix)
        recode_permits_that_need_another_visa(matrix)
        if "2020-11" <= date < "2025-01-12":
            recode_etas_filed_as_e_visas(matrix, date, eta_corridors)
    return snapshots
