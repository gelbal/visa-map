# ABOUTME: Assembles the ordered set of snapshots: the rebuilt rules of 2014 and the passport-index series.
# ABOUTME: data/snapshots.json lists them with their dates, notes and what each can be compared on.
import json

from pipeline import corrections, fetch, passport_index, reconstruction

SNAPSHOT_LIST = fetch.ROOT / "data" / "snapshots.json"


def load():
    """[{id, date, note, comparable, source, matrix}] from oldest to newest."""
    listed = json.loads(SNAPSHOT_LIST.read_text())
    sources = {s["id"]: s for s in fetch.load_manifest()}
    series = passport_index.load_all()

    def complete(snapshot):
        source = sources[snapshot["rawId"]]
        matrix = series[source["date"]]
        if snapshot.get("reconstructed"):
            return {
                **snapshot,
                "source": source,
                "matrix": reconstruction.undo(matrix),
                "reconstructed": reconstruction.describe(source),
            }
        if snapshot.get("corrected"):
            return {
                **snapshot,
                "source": source,
                "matrix": corrections.apply(matrix),
                "correctedCorridors": corrections.corridor_count(),
            }
        return {**snapshot, "source": source, "matrix": matrix}

    return [complete(snapshot) for snapshot in listed]
