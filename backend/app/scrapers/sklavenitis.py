"""sklavenitis.gr — server-rendered. Each product card embeds GA4 analytics JSON with id/brand/category."""
from __future__ import annotations

import json

from selectolax.parser import HTMLParser

from .base import FlyerInfo, Item, Scraper
from .fetch import get_html
from .text import abs_url, clean, parse_price, parse_unit_price

BASE = "https://www.sklavenitis.gr"


def _ga4(node) -> dict:
    raw = node.attributes.get("data-plugin-analyticsevent")
    if not raw:
        return {}
    try:
        data = json.loads(raw)
        return data[0]["data"]["ecommerce"]["items"][0]
    except (ValueError, KeyError, IndexError, TypeError):
        return {}


def parse(html: str) -> list[Item]:
    tree = HTMLParser(html)
    items: list[Item] = []
    for card in tree.css("div.product"):
        title = card.css_first("a.product__title")
        price_el = card.css_first(".priceProduct .priceContainer__price")
        if not title or not price_el:
            continue
        ga = _ga4(card)
        price = parse_price(price_el.attributes.get("data-price", "") + "€") or parse_price(price_el.text())
        if price is None:
            continue
        old = None
        for det in card.css(".priceContainer__detail"):
            txt = clean(det.text())
            if txt.startswith("Βασική Τιμή"):
                old = parse_price(txt)
        unit_el = card.css_first(".priceAnagogis .priceContainer__price")
        unit_price, unit = parse_unit_price(clean(unit_el.text()) if unit_el else None)
        badges = [clean(b.attributes.get("data-text") or b.text()) for b in card.css(".badge")]
        img = card.css_first(".product__img img")
        href = title.attributes.get("href")
        sku = ga.get("item_id") or (href or "").rstrip("/").rsplit("-", 1)[-1]
        items.append(Item(
            chain="sklavenitis", name=clean(title.text()), price=price, old_price=old, ext_id=str(sku),
            url=abs_url(BASE, href), image=abs_url(BASE, img.attributes.get("src") if img else None),
            unit_price=unit_price, unit=unit, brand=ga.get("item_brand"), category=ga.get("item_category2") or ga.get("item_category"),
            badges=[b for b in badges if b],
        ).finalize())
    return items


class Sklavenitis(Scraper):
    key = "sklavenitis"
    name = "Σκλαβενίτης"
    homepage = BASE

    def search(self, query: str, limit: int = 40) -> list[Item]:
        return parse(get_html(f"{BASE}/apotelesmata-anazitisis/", params={"q": query}))[:limit]

    def offers(self, max_pages: int = 3) -> list[Item]:
        out: list[Item] = []
        seen: set[str] = set()
        for pg in range(1, max_pages + 1):
            params = {"pg": pg} if pg > 1 else None
            batch = [i for i in parse(get_html(f"{BASE}/sylloges/prosfores-hamiles-times/", params=params)) if i.ext_id not in seen]
            if not batch:
                break
            seen.update(i.ext_id for i in batch)
            out += batch
        return out

    def flyers(self) -> list[FlyerInfo]:
        tree = HTMLParser(get_html(f"{BASE}/stores/katalogoi/"))
        out = []
        for a in tree.css('a[href*="/files/catalogues/"]'):
            href = a.attributes.get("href") or ""
            if not href.endswith("index.html"):
                continue
            img = a.css_first("img")
            title = clean(a.attributes.get("title") or a.text() or (img.attributes.get("alt") if img else "")) or "Κατάλογος"
            cover = None
            if img:
                cover = img.attributes.get("src") or img.attributes.get("data-src")
            url = abs_url(BASE, href)
            out.append(FlyerInfo(chain="sklavenitis", title=title, url=url, embed_url=url, cover=abs_url(BASE, cover)))
        return list({f.url: f for f in out}.values())
