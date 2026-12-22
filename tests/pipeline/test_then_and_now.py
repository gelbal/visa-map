# ABOUTME: Checks who changed group between 2014 and today, and which dated rule changes moved them.
# ABOUTME: Hand-made groups test the comparison; the real snapshots test the counterfactuals.
from pipeline import then_and_now


def detected(**groups):
    """Groups given as id=(members, confidence); 'none' lists the countries outside every group."""
    none = groups.pop("none", [])
    return {
        "groups": [
            {"id": key, "members": sorted(members), "confidence": {m: share for m in members}}
            for key, (members, share) in groups.items()
        ],
        "ungrouped": none,
    }


THEN = detected(west=(["AAA", "BBB"], 0.9), gulf=(["CCC"], 0.8), none=["DDD"])
NOW = detected(west=(["AAA", "CCC"], 0.95), gulf=(["BBB"], 0.5), none=["DDD"])


def test_a_move_names_both_groups_and_both_confidences():
    moves = then_and_now.moves(THEN, NOW)
    assert moves == [
        {"iso3": "BBB", "from": "west", "to": "gulf", "fromConfidence": 0.9, "toConfidence": 0.5},
        {"iso3": "CCC", "from": "gulf", "to": "west", "fromConfidence": 0.8, "toConfidence": 0.95},
    ]


def test_a_country_that_leaves_every_group_has_no_confidence_there():
    now = detected(west=(["AAA", "BBB"], 0.9), none=["CCC", "DDD"])
    (move,) = then_and_now.moves(THEN, now)
    assert move == {"iso3": "CCC", "from": "gulf", "to": "ungrouped", "fromConfidence": 0.8, "toConfidence": None}


def certain(iso3, then=THEN, now=NOW, checks=(), changed=()):
    homes = then_and_now.homes
    return then_and_now.is_certain(iso3, homes(then), homes(now), [homes(c) for c in checks], changed)


def test_an_answer_is_certain_only_when_it_is_confident_in_both_years():
    assert certain("CCC")
    assert certain("AAA")
    assert certain("DDD")
    assert not certain("BBB")


def test_an_answer_is_certain_only_when_every_other_reading_starts_from_the_same_group():
    elsewhere = detected(west=(["AAA", "BBB", "CCC"], 0.9), none=["DDD"])
    assert certain("CCC", checks=[THEN])
    assert not certain("CCC", checks=[THEN, elsewhere])
    assert certain("AAA", checks=[THEN, elsewhere])


def test_an_answer_is_certain_only_when_every_setting_gives_the_same_answer():
    assert certain("CCC", changed=[{"BBB", "CCC"}, {"CCC"}])
    assert not certain("CCC", changed=[{"BBB", "CCC"}, {"BBB"}])
    assert certain("AAA", changed=[{"BBB", "CCC"}])
    assert not certain("AAA", changed=[{"AAA", "CCC"}])


def test_groups_of_two_years_are_matched_one_to_one_by_the_members_they_share():
    then = [{"A", "B", "C", "D"}, {"E", "F"}, {"G"}]
    now = [{"E", "F", "G"}, {"A", "B", "C"}, {"D"}]
    # G joined the group of E and F, and D left to stand alone.
    assert then_and_now.changed_between(then, now, "ABCDEFG") == {"D", "G"}


def test_a_country_outside_every_group_has_changed_only_if_it_was_in_one_before():
    then, now = [{"A", "B"}], [{"B", "C"}]
    assert then_and_now.changed_between(then, now, "ABCD") == {"A", "C"}


def test_a_change_is_taken_back_only_where_its_rule_still_holds():
    change = {"id": "x", "destinations": ["DDD"], "passports": ["AAA", "BBB"], "codeBefore": "R", "code": "F"}
    today = {
        "AAA": {"AAA": "-", "BBB": "F", "DDD": "F"},
        "BBB": {"AAA": "F", "BBB": "-", "DDD": "V"},
        "DDD": {"AAA": "F", "BBB": "F", "DDD": "-"},
    }
    taken_back = then_and_now.take_back(today, change)
    assert taken_back["AAA"]["DDD"] == "R"
    assert taken_back["BBB"]["DDD"] == "V"
    assert today["AAA"]["DDD"] == "F"


def test_own_rules_of_2014_replace_one_row_and_one_column():
    then = {"AAA": {"AAA": "-", "BBB": "R", "CCC": "R"}, "BBB": {"AAA": "R"}, "CCC": {"AAA": "R"}}
    now = {
        "AAA": {"AAA": "-", "BBB": "F", "CCC": "F"},
        "BBB": {"AAA": "F", "BBB": "-", "CCC": "F"},
        "CCC": {"AAA": "F", "BBB": "F", "CCC": "-"},
    }
    mixed = then_and_now.with_own_rules_of(then, now, "AAA")
    assert mixed["AAA"] == {"AAA": "-", "BBB": "R", "CCC": "R"}
    assert mixed["BBB"] == {"AAA": "R", "BBB": "-", "CCC": "F"}


def test_only_changes_that_touch_the_country_and_still_hold_can_drive_its_move():
    changes = [
        {"id": "a", "destinations": ["DDD"], "passports": ["AAA"], "codeBefore": "R", "code": "F"},
        {"id": "b", "destinations": ["AAA"], "passports": ["BBB"], "codeBefore": "R", "code": "F"},
        {"id": "c", "destinations": ["DDD"], "passports": ["BBB"], "codeBefore": "R", "code": "F"},
    ]
    assert [c["id"] for c in then_and_now.touching("AAA", changes)] == ["a", "b"]
