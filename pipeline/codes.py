# ABOUTME: The category codes used in every matrix, and which of them open the door.
# ABOUTME: opensDoor is None when the source does not let us tell.

CATEGORIES = [
    {"code": "F", "key": "visa-free", "label": "Visa-free", "opensDoor": True},
    {"code": "A", "key": "visa-on-arrival", "label": "Visa on arrival", "opensDoor": True},
    {"code": "T", "key": "eta", "label": "Electronic travel authorisation", "opensDoor": True},
    {"code": "E", "key": "e-visa", "label": "E-visa", "opensDoor": False},
    {"code": "R", "key": "visa-required", "label": "Visa required", "opensDoor": False},
    {"code": "N", "key": "no-admission", "label": "No admission", "opensDoor": False},
    {"code": "C", "key": "pandemic-closure", "label": "Closed by the pandemic", "opensDoor": False},
    {"code": "V", "key": "on-arrival-or-e-visa", "label": "Visa on arrival or e-visa", "opensDoor": None},
    {"code": "-", "key": "self", "label": "Own country", "opensDoor": None},
    {"code": "?", "key": "unknown", "label": "No data", "opensDoor": None},
]

OPEN = frozenset(c["code"] for c in CATEGORIES if c["opensDoor"])
CLOSED = frozenset(c["code"] for c in CATEGORIES if c["opensDoor"] is False)
VISA_FREE = frozenset("F")
NO_VISA = frozenset("FT")
