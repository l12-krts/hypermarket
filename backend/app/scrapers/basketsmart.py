"""basketsmart.gr — server-rendered comparison of 11 chains (data from posokanei.gov.gr). Fast: plain HTTP."""
from __future__ import annotations

from selectolax.parser import HTMLParser

from ..chains import chain_key
from .base import Item, Scraper
from .fetch import get_html
from .text import abs_url, clean, parse_price, parse_unit_price

BASE = "https://basketsmart.gr"


def parse(html: str) -> list[Item]:
    tree = HTMLParser(html)
    items: list[Item] = []
    for art in tree.css("article.result"):
        title = art.css_first("a.result-title")
        if not title:
            continue
        name = clean(title.text())
        group = (title.attributes.get("href") or "").rstrip("/").split("/")[-1]
        img = art.css_first(".result-thumb img")
        image = img.attributes.get("src") if img else None
        cat = art.css_first(".result-head .small.muted.hide-sm")
        category = clean(cat.text()) if cat else None
        for row in art.css(".prow"):
            store = row.css_first(".store-name")
            ck = chain_key(store.text() if store else None)
            price_el = row.css_first(".price")
            price = parse_price(price_el.text() if price_el else None)
            if not ck or price is None:
                continue
            unit_el = row.css_first(".prow-unit")
            unit_price, unit = parse_unit_price(unit_el.text() if unit_el else None)
            tags = [clean(t.text()) for t in row.css(".tag") if "tag-cheap" not in (t.attributes.get("class") or "")]
            link = row.css_first("a.prow-out")
            href = link.attributes.get("href") if link else None
            if href and "posokanei.gov.gr" in href:
                href = None
            items.append(Item(
                chain=ck, name=name, price=price, ext_id=f"bs:{group}", url=href or abs_url(BASE, f"/compare/{group}"),
                image=image, unit_price=unit_price, unit=unit, category=category, badges=tags,
                group_key=f"basketsmart:{group}",
            ).finalize())
    return items


class BasketSmart(Scraper):
    key = "basketsmart"
    name = "BasketSmart"
    kind = "aggregator"
    homepage = BASE

    def search(self, query: str, limit: int = 40) -> list[Item]:
        return parse(get_html(f"{BASE}/search", params={"q": query}))[: limit * 8]
