"""bigle.gr — server-rendered comparison site. Class names are scrambled per deploy, so we parse by structure:
each tile links to /products?code=<uuid>&showcase=<chain>, has an <h3> name and two <span>s (price, unit price)."""
from __future__ import annotations

from urllib.parse import parse_qs, urlparse

from selectolax.parser import HTMLParser

from ..chains import chain_key
from .base import Item, Scraper
from .fetch import get_html
from .text import abs_url, clean, parse_price, parse_unit_price

BASE = "https://www.bigle.gr"
SHOWCASE = {"my_market": "mymarket", "market_in": "marketin"}


def parse(html: str) -> list[Item]:
    tree = HTMLParser(html)
    items: dict[str, Item] = {}
    for tile in tree.css("div.white-container"):
        links = tile.css('a[href^="/products?code="]')
        if not links:
            continue
        q = parse_qs(urlparse(links[0].attributes.get("href") or "").query)
        code, show = (q.get("code") or [None])[0], (q.get("showcase") or [None])[0]
        ck = SHOWCASE.get(show or "") or chain_key(show)
        if not code or not ck:
            continue
        raw = max((clean(a.text()) for a in links), key=len, default="")
        price = old = unit_price = unit = None
        for s in tile.css("span"):
            if any(c.tag == "span" for c in s.iter()):
                continue
            t = clean(s.text())
            if "€" not in t:
                continue
            if "ανά" in t or "/" in t:
                unit_price, unit = parse_unit_price(t.replace(" ανά ", "/"))
            elif "hidden" in s.attributes:
                old = parse_price(t)
            elif price is None:
                price = parse_price(t)
        if price is None or not raw:
            continue
        brand, _, rest = raw.partition(" | ")
        name = f"{brand} {rest}" if rest else raw
        img = tile.css_first("img.results-product-image")
        badges = ["Έκπτωση"] if tile.css_first("img.discount-icon") is not None else []
        items.setdefault(f"{ck}:{code}", Item(
            chain=ck, name=name, price=price, old_price=old, ext_id=f"bigle:{code}", url=abs_url(BASE, links[0].attributes.get("href")),
            image=abs_url(BASE, img.attributes.get("src")) if img else None, unit_price=unit_price, unit=unit,
            brand=brand if rest else None, group_key=f"bigle:{code}", badges=badges,
        ).finalize())
    return list(items.values())


class Bigle(Scraper):
    key = "bigle"
    name = "bigle.gr"
    kind = "aggregator"
    homepage = BASE

    def search(self, query: str, limit: int = 40) -> list[Item]:
        return parse(get_html(f"{BASE}/results", params={"keyword": query}))[: limit * 4]

    def offers(self, max_pages: int = 1) -> list[Item]:
        """The home page lists the day's biggest discounts across chains."""
        return [i for i in parse(get_html(BASE + "/")) if i.on_offer]
