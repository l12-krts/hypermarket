"""mymarket.gr — server-rendered (Laravel + Stimulus). GA JSON on each <article> carries id/brand/category."""
from __future__ import annotations

import json
import re

from selectolax.parser import HTMLParser

from .base import FlyerInfo, Item, Scraper
from .fetch import get_html
from .publitas import publitas_flyer
from .text import clean, parse_price

BASE = "https://www.mymarket.gr"


def parse(html: str) -> list[Item]:
    tree = HTMLParser(html)
    items: list[Item] = []
    for art in tree.css("article.product--teaser"):
        try:
            ga = json.loads(art.attributes.get("data-google-analytics-item-value") or "{}")
        except ValueError:
            ga = {}
        link = art.css_first("h3 a") or art.css_first("a[rel=bookmark]")
        price_el = art.css_first(".teaser-display-price")
        if not link or not price_el:
            continue
        whole = price_el.css_first(".teaser-display-price-whole")
        frac = price_el.css_first(".teaser-display-price-fraction")
        price = None
        if whole:
            price = float(f"{clean(whole.text())}.{clean(frac.text()) if frac else '00'}")
        price = price or parse_price(price_el.text()) or (float(ga["price"]) if ga.get("price") else None)
        if price is None:
            continue
        old = None
        unit_price = unit = None
        per_kg = any("κιλού" in clean(s.text()) for s in art.css(".prices-wrapper span"))
        for w in art.css(".measure-label-wrapper"):
            spans = w.css("span")
            if not spans:
                continue
            val = parse_price(spans[0].text())
            label = clean(w.text())
            if "line-through" in (spans[0].attributes.get("class") or ""):
                if per_kg or "κιλού" not in label and "λίτρου" not in label:
                    old = val
                continue
            if "κιλ" in label:
                unit_price, unit = val, "kg"
            elif "λίτρ" in label:
                unit_price, unit = val, "lt"
            elif "τεμ" in label:
                unit_price, unit = val, "τεμ"
        badges = [clean(n.text()) for n in art.css(".offer-note")]
        img = art.css_first("img[data-main-image]") or art.css_first(".teaser-image-container img")
        name = clean((link.css_first("p") or link).text()) or ga.get("name", "")
        items.append(Item(
            chain="mymarket", name=name, price=price, old_price=old, ext_id=str(ga.get("id") or art.attributes.get("data-id")),
            url=link.attributes.get("href"), image=img.attributes.get("src") if img else None,
            unit_price=unit_price, unit=unit, brand=ga.get("brand"), category=ga.get("category2") or ga.get("category"),
            badges=[b for b in badges if b],
        ).finalize())
    return items


class MyMarket(Scraper):
    key = "mymarket"
    name = "My Market"
    homepage = BASE

    def search(self, query: str, limit: int = 40) -> list[Item]:
        return parse(get_html(f"{BASE}/search", params={"query": query}))[:limit]

    def offers(self, max_pages: int = 3) -> list[Item]:
        out: list[Item] = []
        for page in range(1, max_pages + 1):
            batch = parse(get_html(f"{BASE}/offers", params={"page": page} if page > 1 else None))
            if not batch:
                break
            out += batch
        return out

    def flyers(self) -> list[FlyerInfo]:
        html = get_html(f"{BASE}/fylladio-my-market")
        out = []
        for src in dict.fromkeys(re.findall(r"(https://fylladio\.mymarket\.gr/[\w-]+)", html)):
            f = publitas_flyer("mymarket", src)
            if f:
                out.append(f)
        return out
