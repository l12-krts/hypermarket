"""The supermarket chains HyperMarket knows about (independent of which source reported a price)."""
from __future__ import annotations

from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class Chain:
    key: str
    name: str
    name_en: str
    color: str  # brand colour, sampled from the chain's own logo
    website: str
    card: str | None = None  # loyalty program name
    note: str | None = None
    logo: str | None = None  # square mark (served from frontend/public)
    wordmark: str | None = None  # wide logo


CHAINS: dict[str, Chain] = {c.key: c for c in [
    Chain("ab", "ΑΒ Βασιλόπουλος", "AB Vassilopoulos", "#00a0e1", "https://www.ab.gr", "AB Plus",
          logo="/logos/ab-mark.svg", wordmark="/logos/ab.svg"),
    Chain("sklavenitis", "Σκλαβενίτης", "Sklavenitis", "#f47920", "https://www.sklavenitis.gr", None,
          note="No loyalty-card programme.", logo="/logos/sklavenitis-mark.svg", wordmark="/logos/sklavenitis.svg"),
    Chain("masoutis", "Μασούτης", "Masoutis", "#e41824", "https://www.masoutis.gr", "mascard",
          logo="/logos/masoutis-mark.png", wordmark="/logos/masoutis.png"),
    Chain("mymarket", "My Market", "My Market", "#d2232a", "https://www.mymarket.gr", None,
          note="No loyalty-card programme.", logo="/logos/mymarket-mark.png", wordmark="/logos/mymarket.svg"),
    Chain("kritikos", "Κρητικός", "Kritikos", "#e41824", "https://kritikos-sm.gr", "Κρητικός club card",
          note="kritikos-sm.gr now redirects to masoutis.gr; prices come from the aggregators.",
          logo="/logos/kritikos-mark.png", wordmark="/logos/kritikos.png"),
    Chain("thanopoulos", "Θανόπουλος", "Thanopoulos", "#1f5fb0", "https://www.thanopoulos.gr", "Bonus κάρτα μέλους",
          logo="/logos/thanopoulos-mark.png", wordmark="/logos/thanopoulos.png"),
    Chain("galaxias", "Γαλαξίας", "Galaxias", "#0e62af", "https://galaxias.shop", "Κάρτα Bonus",
          logo="/logos/galaxias-mark.png", wordmark="/logos/galaxias.svg"),
    Chain("bazaar", "Bazaar", "Bazaar", "#007848", "https://www.bazaar-online.gr", "Bazaar card", logo="/logos/bazaar-mark.png"),
    Chain("xalkiadakis", "Χαλκιαδάκης", "Xalkiadakis", "#2154b3", "https://xalkiadakis.gr", "Xtra card",
          logo="/logos/xalkiadakis-mark.png", wordmark="/logos/xalkiadakis.png"),
    Chain("synka", "ΣΥΝ.ΚΑ", "Synka", "#d81824", "https://www.synka-sm.gr", "Bonus Card", logo="/logos/synka-mark.png"),
    Chain("lidl", "Lidl", "Lidl", "#0050aa", "https://www.lidl-hellas.gr", "Lidl Plus", logo="/logos/lidl-mark.svg"),
    Chain("marketin", "Market In", "Market In", "#d81818", "https://www.market-in.gr", logo="/logos/marketin-mark.png"),
    Chain("efresh", "e-Fresh", "e-Fresh", "#84c030", "https://www.e-fresh.gr", logo="/logos/efresh-mark.png"),
    Chain("other", "Άλλο", "Other", "#6b7280", ""),
]}

# Names aggregators print → our chain key
ALIASES = {
    "σκλαβενιτης": "sklavenitis", "sklavenitis": "sklavenitis", "skl": "sklavenitis",
    "αβ": "ab", "αβ βασιλοπουλος": "ab", "ab": "ab", "ab βασιλοπουλος": "ab", "βασιλοπουλος": "ab",
    "μασουτης": "masoutis", "masoutis": "masoutis", "mas": "masoutis",
    "my market": "mymarket", "mymarket": "mymarket", "mm": "mymarket",
    "κρητικος": "kritikos", "kritikos": "kritikos", "krt": "kritikos",
    "θανοπουλος": "thanopoulos", "thanopoulos": "thanopoulos", "thn": "thanopoulos",
    "γαλαξιας": "galaxias", "galaxias": "galaxias", "glx": "galaxias",
    "bazaar": "bazaar", "bzr": "bazaar", "μπαζααρ": "bazaar",
    "χαλκιαδακης": "xalkiadakis", "xalkiadakis": "xalkiadakis", "xlk": "xalkiadakis", "chalkiadakis": "xalkiadakis",
    "συν.κα": "synka", "συνκα": "synka", "synka": "synka", "syn.ka": "synka",
    "lidl": "lidl", "ldl": "lidl", "λιντλ": "lidl",
    "market in": "marketin", "marketin": "marketin", "mi": "marketin",
    "e-fresh": "efresh", "efresh": "efresh", "ef": "efresh",
}


def chain_key(label: str | None) -> str | None:
    from .scrapers.text import strip_accents

    if not label:
        return None
    k = strip_accents(label.strip().lower())
    return ALIASES.get(k) or ALIASES.get(k.replace(" ", ""))


def chains_json() -> list[dict]:
    return [asdict(c) for c in CHAINS.values()]
