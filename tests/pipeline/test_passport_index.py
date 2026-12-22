# ABOUTME: Checks that every passport-index file is read into one shared set of category codes.
# ABOUTME: Uses corridors whose real rules are well known to catch label swaps and missing categories.
from pipeline import passport_index

SNAPSHOTS = passport_index.load_all()


def codes(passport, destination):
    return {date: matrix[passport][destination] for date, matrix in SNAPSHOTS.items()}


def test_every_snapshot_covers_the_same_199_passports_and_destinations():
    for matrix in SNAPSHOTS.values():
        assert len(matrix) == 199
        assert set(matrix) == set(SNAPSHOTS["2026-02-17"])
        assert all(set(row) == set(matrix) for row in matrix.values())


def test_the_diagonal_and_only_the_diagonal_is_self():
    for matrix in SNAPSHOTS.values():
        for passport, row in matrix.items():
            assert [d for d, code in row.items() if code == "-"] == [passport]


def test_us_esta_is_an_eta_in_every_year_despite_three_source_labels():
    seen = codes("DEU", "USA")
    assert seen.pop("2020-11-19") == "C"
    assert set(seen.values()) == {"T"}


def test_visa_on_arrival_in_egypt_survives_the_swapped_labels_of_2020():
    seen = codes("DEU", "EGY")
    assert {seen[d] for d in ("2018-01-09", "2019-01-04", "2020-01-13")} == {"V"}
    assert {code for d, code in seen.items() if d >= "2020-11-19"} == {"A"}


def test_indian_e_visa_is_never_counted_as_an_eta():
    assert set(codes("DEU", "IND").values()) <= {"E", "C"}


def test_ivorian_pre_enrolment_is_never_counted_as_an_eta():
    assert set(codes("DEU", "CIV").values()) == {"E"}


def test_kenyan_e_visa_becomes_an_eta_only_when_the_scheme_starts():
    seen = codes("DEU", "KEN")
    assert seen["2023-01-11"] == "E"
    assert seen["2024-01-05"] == "T"
    assert seen["2025-01-12"] == "T"


def test_pandemic_closures_have_their_own_code():
    assert codes("DEU", "NZL")["2021-01-25"] == "C"
    assert codes("DEU", "NZL")["2020-01-13"] == "T"


def test_ambiguous_code_only_appears_before_the_source_separated_e_visas():
    for date, matrix in SNAPSHOTS.items():
        has_ambiguous = any("V" in row.values() for row in matrix.values())
        assert has_ambiguous == (date < "2020-11")


def test_every_eta_scheme_has_a_source_or_was_already_labelled_an_eta_in_january_2020():
    labelled = {d for row in SNAPSHOTS["2020-01-13"].values() for d, code in row.items() if code == "T"}
    for iso3, scheme in passport_index.ETA_RULES["schemes"].items():
        assert iso3 in labelled or scheme["sourceUrl"].startswith("https://"), iso3


def test_a_permit_that_needs_another_countrys_visa_is_never_open():
    for passport in ("KHM", "VNM", "LAO", "MMR", "IND", "IDN"):
        assert set(codes(passport, "TWN").values()) <= {"R", "C"}, passport
    assert codes("PHL", "TWN")["2026-02-17"] == "F"


def test_other_taiwanese_e_visas_keep_their_code():
    before, after = passport_index.read_snapshot("2026-02-17"), SNAPSHOTS["2026-02-17"]
    holders = [passport for passport in before if before[passport]["TWN"] == "E"]
    assert holders and {after[passport]["TWN"] for passport in holders} == {"E"}
