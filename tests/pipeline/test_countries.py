# ABOUTME: Checks the country metadata joined from Natural Earth and the World Bank.
# ABOUTME: Covers the codes, names and label points that the map depends on.
import pytest

from pipeline import countries, passport_index

ORDER = sorted(passport_index.read_snapshot("2026-02-17"))
TABLE = {c["iso3"]: c for c in countries.load(ORDER)}


def test_every_country_has_complete_metadata():
    assert list(TABLE) == ORDER
    for country in TABLE.values():
        assert len(country["iso2"]) == 2
        assert country["population"] > 0
        assert -180 <= country["lon"] <= 180 and -90 <= country["lat"] <= 90
        assert country["region"] in {"Africa", "Americas", "Asia", "Europe", "Oceania"}
        assert isinstance(country["schengen"], bool)


def test_numeric_codes_are_three_digit_strings_and_only_kosovo_has_none():
    assert TABLE["TUR"]["numeric"] == "792"
    assert TABLE["AFG"]["numeric"] == "004"
    assert [c["iso3"] for c in TABLE.values() if c["numeric"] is None] == ["XKX"]


def test_names_are_the_ones_readers_expect():
    assert TABLE["TUR"]["name"] == "Türkiye"
    assert TABLE["CIV"]["name"] == "Côte d'Ivoire"
    assert TABLE["CZE"]["name"] == "Czechia"
    assert len({c["name"] for c in TABLE.values()}) == 199


def test_france_is_placed_in_europe():
    assert -5 < TABLE["FRA"]["lon"] < 9 and 42 < TABLE["FRA"]["lat"] < 51


def test_population_comes_from_the_world_bank_with_natural_earth_for_the_two_it_omits():
    assert 85_000_000 < TABLE["TUR"]["population"] < 87_000_000
    assert 22_000_000 < TABLE["TWN"]["population"] < 25_000_000
    assert TABLE["VAT"]["population"] < 1500


def test_points_sit_on_the_main_island_so_that_the_map_is_not_stretched():
    # Natural Earth labels Kiribati on Christmas Island, on the far side of the date line.
    assert TABLE["KIR"]["lon"] == pytest.approx(173, abs=0.5)
    assert TABLE["KIR"]["lat"] == pytest.approx(1.4, abs=0.2)
    assert TABLE["FRA"]["lon"] > 0 and TABLE["USA"]["lat"] < 50 and TABLE["NLD"]["lon"] > 0
