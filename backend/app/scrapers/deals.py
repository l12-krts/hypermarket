"""Turn the promo badges a store prints next to a product into a structured deal."""
from __future__ import annotations

import re
from dataclasses import dataclass

from .text import strip_accents, to_float


@dataclass
class DealInfo:
    type: str  # percent | price_cut | multibuy | points | spend_get | other
    text: str
    points_value: float | None = None  # € returned as loyalty points
    spend_threshold: float | None = None  # € you need to spend
    percent: float | None = None
    points: int | None = None  # number of loyalty points, when the store states points instead of €


_NUM = r"(\d+(?:[.,]\d{1,2})?)"


def classify(badges: list[str] | str | None, price: float | None = None, old_price: float | None = None) -> DealInfo | None:
    if isinstance(badges, str):
        badges = [badges]
    parts = [b.strip() for b in (badges or []) if b and b.strip()]
    text = " · ".join(dict.fromkeys(parts))
    norm = strip_accents(text.lower())

    if norm:
        # "Με αγορές 12€ ... κερδίζεις 4€ σε πόντους" / "spend 12€ get 4€"
        spend = re.search(r"(?:αγορες|αγορα|spend|ψωνισε|ψωνιζεις)\D{0,25}" + _NUM + r"\s*€", norm)
        earn = re.search(_NUM + r"\s*€\s*(?:σε|in)?\s*(?:ποντ|points|bonus|επιστροφ|δωροεπιταγ|κουπον)", norm) or re.search(
            r"(?:κερδιζεις|κερδισε|επιστροφη|get|earn)\D{0,20}" + _NUM + r"\s*€", norm
        )
        if spend and earn:
            return DealInfo("spend_get", text, points_value=to_float(earn.group(1)), spend_threshold=to_float(spend.group(1)))
        # AB: "Με 8€-100 ΑΒ Plus πόντοι" → spend 8€, get 100 points
        m = re.search(r"με\s*" + _NUM + r"\s*€\s*[-–:]?\s*(\d+)\s*(?:(?:ab|αβ)\s*plus\s*|bonus\s*)?(?:ποντ|points)", norm)
        if m:
            return DealInfo("spend_get", text, spend_threshold=to_float(m.group(1)), points=int(m.group(2)))
        m = re.search(r"(\d+)\s*(?:(?:ab|αβ)\s*plus\s*|extra\s*|bonus\s*)?(?:ποντοι|ποντους|points)", norm)
        if m and re.search(r"ποντ|points", norm):
            return DealInfo("points", text, points=int(m.group(1)), points_value=to_float(earn.group(1)) if earn else None)
        if re.search(r"ποντ|points|bonus|μπονους|xtra|club\s*card", norm):
            pts = to_float(earn.group(1)) if earn else None
            return DealInfo("points", text, points_value=pts)
        m = re.search(r"(\d)\s*\+\s*(\d)", norm)
        if m:
            return DealInfo("multibuy", text)
        m = re.search(r"(?:-|κερδος|εκπτωση|εως)\s*" + _NUM + r"\s*%", norm) or re.search(_NUM + r"\s*%", norm)
        if m:
            return DealInfo("percent", text, percent=to_float(m.group(1)))
        m = re.search(r"-\s*" + _NUM + r"\s*€", norm)
        if m:
            return DealInfo("price_cut", text)

    if price is not None and old_price and old_price > price + 0.005:
        pct = round((old_price - price) / old_price * 100)
        return DealInfo("percent", text or f"-{pct}%", percent=pct)
    if norm and re.search(r"προσφορ|offer|super\s*τιμη|χαμηλ|μειωση|hot|χοτ|δωρο|χρυσες τιμες|εκπτωση", norm):
        return DealInfo("other", text)
    return None
