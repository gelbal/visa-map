# ABOUTME: Rebuilds the visa rules of 7 August 2014 by undoing dated rule changes in the January 2018 snapshot.
# ABOUTME: data/changes-2014-2018.json lists each change with its date, its source and the rule before it.
import calendar
import json
from datetime import date

from pipeline import fetch, legacy

CHANGES = fetch.ROOT / "data" / "changes-2014-2018.json"
STANDS_FOR = "2014-08-07"
BETWEEN_THE_READINGS = f"{STANDS_FOR}/2018-01-09"


def load():
    return json.loads(CHANGES.read_text())["changes"]


def not_covered():
    """Destinations or passports the pages of August 2014 leave out, so an unchanged rule there proves nothing."""
    return json.loads(CHANGES.read_text())["notCovered"]


def uncovered_routes(matrix):
    destinations = {row["destination"] for row in not_covered() if "destination" in row}
    passports = {row["passport"] for row in not_covered() if "passport" in row}
    return [(p, d) for p in matrix for d in matrix if p != d and (p in passports or d in destinations)]


def window(change):
    """(earliest, latest) day of a change. A date may stop at the month or the year, or be a range as start/end."""
    start, _, end = change["effective"].partition("/")
    return first_day(start), last_day(end or start)


def first_day(text):
    year, month, day = (text.split("-") + ["1", "1"])[:3]
    return date(int(year), int(month), int(day))


def last_day(text):
    parts = [int(part) for part in text.split("-")]
    year, month = (parts + [12])[:2]
    return date(year, month, parts[2] if len(parts) == 3 else calendar.monthrange(year, month)[1])


def is_dated(change):
    """False when all we know is that the rule differs between the two readings of a page."""
    return change["effective"] != BETWEEN_THE_READINGS


def routes(change):
    return [(p, d) for p in change["passports"] for d in change["destinations"] if p != d]


def replace(matrix, codes):
    """A copy of the matrix with other codes on the given (passport, destination) routes."""
    copy = {passport: dict(row) for passport, row in matrix.items()}
    for (passport, destination), code in codes.items():
        copy[passport][destination] = code
    return copy


def undo(matrix):
    return replace(matrix, {route: change["codeBefore"] for change in load() for route in routes(change)})


def disagreements():
    """{(passport, destination): code} where the page of August 2014 says otherwise, and the base was kept."""
    listed = json.loads(CHANGES.read_text())["disagreements"]
    opened = {(p, row["destination"]): "F" for row in listed for p in row["openOnPage"]}
    return opened | {(p, row["destination"]): "R" for row in listed for p in row["closedOnPage"]}


def other_readings(rebuilt):
    """The rules of 2014 if other evidence is right.

    First the pages of that month, then the 2014 file, wherever we could not settle a route.
    Last, the rules of 2018 on every route whose change we could not date.
    """
    by_page = disagreements()
    file = legacy.load_matrix(sorted(rebuilt))
    codes = {legacy.MARKED_OPEN: "F", legacy.NOT_MARKED: "R"}
    by_file = {(p, d): codes[file[p][d]] for p, d in [*by_page, *uncovered_routes(rebuilt)] if file[p][d] in codes}
    undated = {route: change["code"] for change in load() if not is_dated(change) for route in routes(change)}
    return [replace(rebuilt, by_page), replace(rebuilt, by_file), replace(rebuilt, undated)]


def describe(base):
    changes = load()
    return {
        "standsFor": STANDS_FOR,
        "base": base["id"],
        "baseDate": base["date"],
        "corridors": sum(len(routes(change)) for change in changes),
        "changes": len(changes),
        "sources": len({url for change in changes for url in (change["sourceUrl"], change["ruleBeforeUrl"])}),
        "notCovered": not_covered(),
    }
