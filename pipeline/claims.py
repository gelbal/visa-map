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
    "More than half of all people live in countries whose passports open fewer doors than those of half of all countries": lambda v: (
        v("people-below-median-passport") > 50 and v("typical-person-passport") < v("median-passport")
    ),
    "Several destinations tie as the most open": lambda v: v("most-open-destination-tie") > 1,
    "The most open destinations admit every passport": lambda v: v("most-open-destination") == v("passport-count") - 1,
    "Countries that admit everyone often have few open doors": lambda v: v("open-hosts-below-median") > 50,
    "Few of the passports with the most doors admit most others": lambda v: v("top-passports-that-admit-most") < 25,
    "More than a third of country pairs are one-way": lambda v: v("one-way-pairs") > 100 / 3,
    "A few large groups": lambda v: 3 <= v("group-count") <= 6,
    "The groups are stronger than chance": lambda v: v("group-strength") > 0.15,
    "The groups mostly follow the map": lambda v: v("groups-on-the-map") > 66,
    "The Schengen area opens all of its doors to a passport, or none": lambda v: v("schengen-split-passports") == 0,
    "Most passports with many doors have the Schengen doors among them": lambda v: v("many-doors-with-schengen") > 90,
    "The Schengen doors are not the whole difference": lambda v: v("gap-beyond-schengen") > 0,
    "In most of West and Central Africa, the ranking flips": lambda v: (
        v("flipped-hosts") > 50 and v("flipped-hosts-elsewhere") < 20
    ),
    "Most passports with the most doors open none of the doors there": lambda v: v("flipped-hosts-closed-to-top") > 40,
    "Most of the countries where it flips offer an e-visa": lambda v: v("flipped-hosts-with-e-visa") > 9,
    "The countries where it flips mostly let in African passports": lambda v: v("flipped-hosts-african") > 75,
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
