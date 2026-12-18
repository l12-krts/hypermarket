"""Small text helpers shared by every scraper: prices, units, Greek normalization, product keys."""
from __future__ import annotations

import re
import unicodedata

_PRICE_RE = re.compile(r"(\d{1,4}(?:[.,]\d{3})*(?:[.,]\d{1,2})|\d+)\s*€|€\s*(\d{1,4}(?:[.,]\d{1,2})?)")


def parse_price(text: str | None) -> float | None:
    """'1,25€' / '€ 1 49' / '2.45 €' / '1.234,50 €' → float. Returns None when nothing looks like a price."""
    if not text:
        return None
    t = text.replace("\xa0", " ")
    # mymarket splits euros and cents into separate elements: "€ 1 49"
    m = re.search(r"€\s*(\d{1,4})\s+(\d{2})\b", t)
    if m:
        return float(f"{m.group(1)}.{m.group(2)}")
    m = _PRICE_RE.search(t)
    if not m:
        m2 = re.search(r"\d+[.,]\d{2}", t)
        if not m2:
            return None
        raw = m2.group(0)
    else:
        raw = m.group(1) or m.group(2)
    return to_float(raw)


def to_float(raw: str | None, nd: int = 2) -> float | None:
    if raw is None:
        return None
    raw = str(raw).strip().replace("€", "").replace(" ", "")
    if not raw:
        return None
    if "," in raw and "." in raw:  # 1.234,50 or 1,234.50
        if raw.rfind(",") > raw.rfind("."):
            raw = raw.replace(".", "").replace(",", ".")
        else:
            raw = raw.replace(",", "")
    else:
        raw = raw.replace(",", ".")
    try:
        return round(float(raw), nd)
    except ValueError:
        return None


def all_prices(text: str) -> list[float]:
    out = []
    for m in re.finditer(r"\d{1,4}[.,]\d{2}\s*€|€\s*\d{1,4}[.,]\d{2}", text.replace("\xa0", " ")):
        v = to_float(m.group(0))
        if v is not None:
            out.append(v)
    return out


UNIT_MAP = {
    "κιλ": "kg", "kg": "kg", "κιλό": "kg", "κιλου": "kg",
    "λιτ": "lt", "lt": "lt", "λίτρο": "lt", "l": "lt",
    "τεμ": "τεμ", "pc": "τεμ", "τμχ": "τεμ", "μεζ": "τεμ",
}


def parse_unit_price(text: str | None) -> tuple[float | None, str | None]:
    """'2,50€/λίτρο' → (2.5, 'lt')."""
    if not text:
        return None, None
    m = re.search(r"(\d+[.,]\d+)\s*€?\s*/\s*([^\s.)]+)", text.replace("\xa0", " "))
    if not m:
        return None, None
    unit_raw = strip_accents(m.group(2).lower())
    unit = next((v for k, v in UNIT_MAP.items() if unit_raw.startswith(strip_accents(k))), unit_raw[:6])
    return to_float(m.group(1), 4), unit


def clean(text: str | None) -> str:
    return re.sub(r"\s+", " ", (text or "").replace("\xa0", " ")).strip()


def strip_accents(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", text) if unicodedata.category(c) != "Mn")


def search_text(text: str) -> str:
    """Lowercase, accent-free, final-sigma-free text for LIKE searches."""
    return strip_accents(clean(text).lower()).replace("ς", "σ")


_SIZE_RE = re.compile(
    r"(\d+(?:[.,]\d+)?)\s*(kg|κιλ[όο]?|gr?|γρ\.?|ml|lt?|λιτ(?:ρο|ρα)?|cl|τεμ(?:άχια)?|tem|τμχ|pcs?|x\s*\d+)\b",
    re.IGNORECASE,
)


def extract_size(name: str) -> str | None:
    m = _SIZE_RE.search(name)
    if not m:
        return None
    qty = m.group(1).replace(",", ".")
    unit = strip_accents(m.group(2).lower()).replace(".", "")
    unit = {"κιλ": "kg", "κιλο": "kg", "γρ": "g", "gr": "g", "g": "g", "l": "lt", "λιτ": "lt", "λιτρο": "lt",
            "λιτρα": "lt", "τεμ": "τεμ", "τεμαχια": "τεμ", "tem": "τεμ", "τμχ": "τεμ", "pc": "τεμ", "pcs": "τεμ"}.get(unit, unit)
    try:
        q = float(qty)
        if unit == "ml" and q >= 1000:
            q, unit = q / 1000, "lt"
        if unit == "g" and q >= 1000:
            q, unit = q / 1000, "kg"
        qty = f"{q:g}"
    except ValueError:
        pass
    return f"{qty}{unit}"


_GREEK_TO_LATIN = str.maketrans({
    "α": "a", "β": "v", "γ": "g", "δ": "d", "ε": "e", "ζ": "z", "η": "i", "θ": "th", "ι": "i", "κ": "k",
    "λ": "l", "μ": "m", "ν": "n", "ξ": "x", "ο": "o", "π": "p", "ρ": "r", "σ": "s", "ς": "s", "τ": "t",
    "υ": "y", "φ": "f", "χ": "ch", "ψ": "ps", "ω": "o",
})

_STOP = {"και", "με", "σε", "για", "the", "of", "&", "-", "+", "x"}


def match_key(name: str, ean: str | None = None) -> str:
    """Key used to merge the same product sold by different chains.

    EAN wins when known. Otherwise: transliterated, accent-free tokens, sorted, plus the size, so that
    'ΔΕΛΤΑ Γάλα Φρέσκο 1.5% 1lt' and 'Γάλα ΔΕΛΤΑ φρέσκο 1,5% 1L' collapse to the same key.
    """
    if ean and re.fullmatch(r"\d{8,14}", ean):
        return f"ean:{ean.lstrip('0')}"
    s = search_text(name)
    size = extract_size(s)
    s = _SIZE_RE.sub(" ", s)
    s = re.sub(r"(\d),(\d)", r"\1.\2", s)
    s = re.sub(r"[^\w.%]+", " ", s).translate(_GREEK_TO_LATIN)
    tokens = sorted({t for t in s.split() if t not in _STOP and len(t) > 1 or t.isdigit()})
    return "name:" + " ".join(tokens) + (f"|{size}" if size else "")


def abs_url(base: str, href: str | None) -> str | None:
    if not href:
        return None
    if href.startswith("//"):
        return "https:" + href
    if href.startswith("http"):
        return href
    return base.rstrip("/") + "/" + href.lstrip("/")
