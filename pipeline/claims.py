# ABOUTME: The claims that the story's headlines make, each tied to the findings that must support it.
# ABOUTME: The build stops when one is no longer true, so a refreshed dataset cannot leave a false headline.

CLAIMS = {
    "Between groups, an open door is usually one-way": lambda v: v("one-way-share-between") > 50,
    "One-way doors are more common between groups than inside": lambda v: (
        v("one-way-share-between") > v("one-way-share-inside")
    ),
    "Two-way doors inside groups go well beyond chance": lambda v: (
        v("one-way-share-inside") < v("one-way-share-inside-chance") * 2 / 3
    ),
    "One-way doors usually open for the passport with more doors": lambda v: v("one-way-favours-more-doors") > 50,
    "Most people hold a passport that opens fewer doors than the middle one": lambda v: (
        v("people-below-median-passport") > 50 and v("typical-person-passport") < v("median-passport")
    ),
    "Several destinations tie as the most open": lambda v: v("most-open-destination-tie") > 1,
    "The most open destinations admit every passport": lambda v: v("most-open-destination") == v("passport-count") - 1,
    "Countries that admit everyone often have few open doors": lambda v: v("open-hosts-below-median") > 50,
    "Few of the passports with the most doors admit most others": lambda v: v("top-passports-that-admit-most") < 25,
    "More than a third of country pairs are one-way": lambda v: v("one-way-pairs") > 100 / 3,
    "A few large groups": lambda v: 3 <= v("group-count") <= 6,
    "The groups are stronger than chance": lambda v: v("group-strength") > 0.15,
    "The eleven countries of the scattered 2014 group are in different groups today": lambda v: (
        v("scattered-group-2014") >= 2
    ),
    "Some countries changed group since 2014, and most did not": lambda v: (
        0 < v("groups-then-and-now") < v("passport-count") / 2
    ),
    "Many of the bottom passport's doors are small places": lambda v: (
        v("bottom-passport-small-places") > v("bottom-passport") / 3
    ),
    "Rules move in both directions": lambda v: v("biggest-climber") > 0 > v("biggest-faller"),
    "The main claims do not depend on the definition of a door": lambda v: v("definition-sensitivity") >= 3,
}


def check(findings):
    broken = [claim for claim, holds in CLAIMS.items() if not holds(lambda key: findings[key]["value"])]
    if broken:
        raise ValueError(f"These claims are no longer true: {'; '.join(broken)}")
