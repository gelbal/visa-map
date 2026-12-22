# ABOUTME: The shape shared by all findings, and the small helpers that round and rank their numbers.
# ABOUTME: A finding holds a value, a unit, the snapshot it describes and the detail needed to draw it.
from pipeline import metrics


def finding(value, unit, snapshot, **detail):
    return {"value": value, "unit": unit, "snapshot": snapshot["id"], "detail": detail}


def percent(share):
    return round(100 * share, 1)


def ranking(values, highest_first=True):
    """[{iso3, value, rank}] with ties broken alphabetically."""
    places = metrics.ranks(values)
    sign = -1 if highest_first else 1
    return [
        {"iso3": key, "value": value, "rank": places[key]}
        for key, value in sorted(values.items(), key=lambda item: (sign * item[1], item[0]))
    ]
