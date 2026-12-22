# ABOUTME: Proves the repair of the two mislabelled countries in the 2014 matrix.
# ABOUTME: Each test is one independent piece of evidence for Cocos Islands and Congo.
import csv

from pipeline import legacy

NAMES = legacy.repaired_names()
ROWS = legacy.repaired_rows()


def entrants(name):
    position = NAMES.index(name)
    return {passport for passport, row in ROWS.items() if row[position]}


def test_the_original_file_repeats_two_names():
    original = legacy.original_names()
    assert original[43] == original[48] == "Cook Islands"
    assert original[47] == original[53] == "Czech Republic"


def test_repaired_names_are_unique_and_match_the_original_community_file():
    assert len(set(NAMES)) == 232
    with (legacy.LEGACY_DIR / "country_visa_communities.tsv").open() as file:
        listed = {row["country_list"] for row in csv.DictReader(file, delimiter="\t")}
    assert {"Cocos Islands", "Congo"} <= listed
    assert listed ^ set(NAMES) == {"Palestine, State of", "Palestinian Territory, Occupied"}


def test_every_repaired_row_admits_its_own_citizens():
    assert len(ROWS) == 232
    assert all(row[NAMES.index(name)] == 1 for name, row in ROWS.items())


def test_the_column_repaired_to_congo_is_entered_from_central_africa():
    assert {"Gabon", "Cameroon", "Chad", "Central African Republic"} <= entrants("Congo")
    assert "Germany" not in entrants("Congo")


def test_the_column_kept_as_czech_republic_is_entered_from_the_schengen_area():
    assert {"Germany", "France", "Poland", "Japan"} <= entrants("Czech Republic")
    assert "Gabon" not in entrants("Czech Republic")


def test_cocos_islands_row_resembles_its_australian_neighbour_not_new_zealand():
    def distance(a, b):
        return sum(x != y for x, y in zip(ROWS[a], ROWS[b]))

    assert distance("Cocos Islands", "Christmas Island") < distance("Cook Islands", "Christmas Island")


def test_matrix_uses_the_2014_codes_and_marks_missing_countries_unknown():
    order = ["TUR", "DEU", "COG", "SSD"]
    matrix = legacy.load_matrix(order)
    assert matrix["DEU"] == {"TUR": "O", "DEU": "-", "COG": "X", "SSD": "?"}
    assert matrix["TUR"]["DEU"] == "X"
    assert set(matrix["SSD"].values()) == {"?", "-"}
