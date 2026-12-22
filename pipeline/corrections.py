# ABOUTME: Applies data/corrections.json, the dated rule changes that the last full snapshot does not show.
# ABOUTME: Each correction names its source. The raw snapshot stays as it was published.
import json

from pipeline import fetch

CORRECTIONS = fetch.ROOT / "data" / "corrections.json"


def load():
    return json.loads(CORRECTIONS.read_text())


def apply(matrix):
    corrected = {passport: dict(row) for passport, row in matrix.items()}
    for correction in load():
        for passport in correction["passports"]:
            corrected[passport][correction["destination"]] = correction["code"]
    return corrected


def corridor_count():
    return sum(len(correction["passports"]) for correction in load())


def corridors_in_force_on(date):
    """Corrected corridors whose rule had already taken effect on that date."""
    return sum(len(correction["passports"]) for correction in load() if correction["effective"] <= date)
