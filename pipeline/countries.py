# ABOUTME: Joins country codes, names, regions and label points (Natural Earth) with population (World Bank).
# ABOUTME: Every country is identified by its ISO 3166-1 alpha-3 code, with XKX for Kosovo.
import csv
import io

from pipeline import fetch

# Natural Earth uses its own codes for a few places.
NATURAL_EARTH_CODES = {"KOS": "XKX", "PSX": "PSE", "SDS": "SSD"}

DISPLAY_NAMES = {
    "BHS": "Bahamas",
    "CHN": "China",
    "CIV": "Côte d'Ivoire",
    "COD": "DR Congo",
    "COG": "Congo",
    "CPV": "Cabo Verde",
    "CZE": "Czechia",
    "FSM": "Micronesia",
    "GMB": "Gambia",
    "MAC": "Macao",
    "TLS": "Timor-Leste",
    "TUR": "Türkiye",
    "USA": "United States",
}

# Members of the Schengen area on the date of the latest snapshot. Ireland stays out, and Cyprus has not joined yet.
SCHENGEN = [
    "AUT",
    "BEL",
    "BGR",
    "CHE",
    "CZE",
    "DEU",
    "DNK",
    "ESP",
    "EST",
    "FIN",
    "FRA",
    "GRC",
    "HRV",
    "HUN",
    "ISL",
    "ITA",
    "LIE",
    "LTU",
    "LUX",
    "LVA",
    "MLT",
    "NLD",
    "NOR",
    "POL",
    "PRT",
    "ROU",
    "SVK",
    "SVN",
    "SWE",
]

# The World Bank publishes no population for these two, so they use the Natural Earth estimate.
WITHOUT_WORLD_BANK = ["TWN", "VAT"]

# Natural Earth labels Kiribati on Christmas Island, across the date line from its capital, Tarawa.
POINTS = {"KIR": (173.0, 1.4)}


def read_table(source_id):
    return csv.DictReader(io.StringIO(fetch.read_raw(source_id)))


def load(order):
    places = {NATURAL_EARTH_CODES.get(r["ADM0_A3"], r["ADM0_A3"]): r for r in read_table("natural-earth-countries")}
    population = {r["iso3"]: int(r["population"]) for r in read_table("world-bank-population")}
    return [describe(iso3, places[iso3], population) for iso3 in order]


def describe(iso3, place, population):
    lon, lat = POINTS.get(iso3, (float(place["LABEL_X"]), float(place["LABEL_Y"])))
    numeric = place["ISO_N3_EH"]
    return {
        "iso3": iso3,
        "iso2": place["ISO_A2_EH"],
        "numeric": None if numeric == "-99" else numeric,
        "name": DISPLAY_NAMES.get(iso3, place["NAME_EN"]),
        "region": place["REGION_UN"],
        "subregion": place["SUBREGION"],
        "schengen": iso3 in SCHENGEN,
        "population": int(float(place["POP_EST"])) if iso3 in WITHOUT_WORLD_BANK else population[iso3],
        "lon": round(lon, 3),
        "lat": round(lat, 3),
    }
