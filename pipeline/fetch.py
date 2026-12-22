# ABOUTME: Downloads the pinned sources listed in data/raw/sources.json and stores them gzipped.
# ABOUTME: Every download is checked against its pinned SHA-256, so a changed source stops the run.
import csv
import gzip
import hashlib
import io
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT / "data" / "raw"
MANIFEST = RAW_DIR / "sources.json"

NATURAL_EARTH_COLUMNS = [
    "ADM0_A3",
    "ISO_A3_EH",
    "ISO_A2_EH",
    "ISO_N3_EH",
    "NAME_EN",
    "REGION_UN",
    "SUBREGION",
    "LABEL_X",
    "LABEL_Y",
    "POP_EST",
    "POP_YEAR",
]


def load_manifest():
    return json.loads(MANIFEST.read_text())


def read_raw(source_id):
    source = next(s for s in load_manifest() if s["id"] == source_id)
    return gzip.decompress((RAW_DIR / source["file"]).read_bytes()).decode()


def to_csv(rows):
    buffer = io.StringIO()
    csv.writer(buffer, lineterminator="\n").writerows(rows)
    return buffer.getvalue()


def natural_earth_table(geojson):
    """Keep the attribute columns we use and drop 13 MB of geometry."""
    features = json.loads(geojson)["features"]
    rows = [[f["properties"][column] for column in NATURAL_EARTH_COLUMNS] for f in features]
    return to_csv([NATURAL_EARTH_COLUMNS, *sorted(rows)])


def world_bank_table(response):
    """Keep the latest year that has a population for each country."""
    latest = {}
    for row in json.loads(response)[1]:
        code, year, value = row["countryiso3code"], row["date"], row["value"]
        if code and value is not None and year > latest.get(code, ("", 0))[0]:
            latest[code] = (year, value)
    return to_csv([["iso3", "year", "population"], *([code, *latest[code]] for code in sorted(latest))])


EXTRACTORS = {"natural-earth": natural_earth_table, "world-bank": world_bank_table}


def download(source):
    with urllib.request.urlopen(source["url"], timeout=120) as response:
        text = response.read().decode("utf-8")
    extract = EXTRACTORS.get(source.get("extract"))
    return extract(text) if extract else text


def store(source, text, directory=RAW_DIR):
    digest = hashlib.sha256(text.encode()).hexdigest()
    if digest != source["sha256"]:
        raise ValueError(f"{source['id']} does not match its pinned hash (got {digest})")
    (directory / source["file"]).write_bytes(gzip.compress(text.encode(), mtime=0))


def fetch_all():
    for source in load_manifest():
        store(source, download(source))
