"""galaxias.shop — Angular app, rendered with Chrome. Product URLs are /product/<EAN>.

Promotion filters on /eshop/2?promos=... include the loyalty-card deals (Extra Bonus, Bravo Bonus).
The site rate-limits (HTTP 429) quickly, so keep the number of pages low.
"""
from __future__ import annotations

from urllib.parse import quote

from selectolax.parser import HTMLParser

from .base import Item, Scraper
from .fetch import browser
from .text import abs_url, clean, parse_price, parse_unit_price

BASE = "https://galaxias.shop"
PROMOS = {
    "isExtraBonus": "Extra Bonus πόντοι",
    "isBravoBonus": "Bravo Bonus πόντοι",
    "isGoldPrices": "Χρυσές Τιμές",
}


def parse(html: str, promo_label: str | None = None) -> list[Item]:
    tree = HTMLParser(html)
    items: dict[str, Item] = {}
    for card in tree.css("product-card"):
        links = card.css('a[href^="/product/"]')
        if not links:
            continue
        href = links[0].attributes.get("href") or ""
        code = href.rstrip("/").rsplit("/", 1)[-1]
        name = max((clean(a.text()) for a in links), key=len, default="")
        if not name:
            img = card.css_first("img[alt]")
            name = clean((img.attributes.get("alt") or "").removesuffix(" image")) if img else ""
        price_el = card.css_first("div.fw-900 span")
        price = parse_price(price_el.text() if price_el else None)
        if price is None or not name:
            continue
        old = None
        for s in card.css("span, div"):
            style = s.attributes.get("style") or ""
            if "line-through" in style and "€" in s.text():
                old = parse_price(s.text())
                break
        unit_price = unit = None
        for s in card.css("span"):
            t = clean(s.text())
            if "€" in t and "/" in t:
                unit_price, unit = parse_unit_price(t)
                break
        badges = []
        top = card.css_first('div[style*="top: -10px"]')
        if top is not None:
            badges = [clean(s.text()) for s in top.css("span") if clean(s.text())]
        if promo_label and promo_label not in badges:
            badges.append(promo_label)
        img = card.css_first("img")
        items.setdefault(code, Item(
            chain="galaxias", name=name, price=price, old_price=old, ext_id=code, url=abs_url(BASE, href),
            image=img.attributes.get("src") if img else None, unit_price=unit_price, unit=unit,
            ean=code if code.isdigit() and len(code) in (8, 12, 13, 14) else None, badges=badges,
        ).finalize())
    return list(items.values())


class Galaxias(Scraper):
    key = "galaxias"
    name = "Γαλαξίας"
    homepage = BASE
    needs_browser = True

    def search(self, query: str, limit: int = 40) -> list[Item]:
        html = browser.render(f"{BASE}/search?query={quote(query)}", wait_for="product-card div.fw-900", scroll=False)
        return parse(html)[:limit]

    def offers(self, max_pages: int = 1) -> list[Item]:
        out: dict[str, Item] = {}
        for promo, label in PROMOS.items():
            html = browser.render(f"{BASE}/eshop/2?promos={promo}", wait_for="product-card div.fw-900")
            for it in parse(html, label):
                out.setdefault(it.ext_id, it)
        return list(out.values())
