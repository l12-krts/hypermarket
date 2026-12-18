"""zuper-market.gr — React + Algolia InstantSearch over 16 chains. Rendered in Chrome like a visitor would.

Product URLs carry the chain prefix and the EAN barcode (/product/glx-5201467015247/...), which makes
zuper the best source for cross-chain matching and for the barcode scanner.
"""
from __future__ import annotations

import re
from urllib.parse import quote

from selectolax.parser import HTMLParser

from ..chains import chain_key
from .base import Item, Scraper
from .fetch import browser
from .text import abs_url, clean, parse_price, parse_unit_price

BASE = "https://www.zuper-market.gr"


def parse(html: str) -> list[Item]:
    tree = HTMLParser(html)
    items: dict[str, Item] = {}
    for card in tree.css("div.border.rounded-lg.p-1"):
        link = card.css_first('a[href^="/product/"]')
        if not link:
            continue
        href = link.attributes.get("href") or ""
        m = re.match(r"/product/([a-z]+)-([^/]+)/", href)
        if not m:
            continue
        prefix, code = m.group(1), m.group(2)
        logo = card.css_first("img[title]")
        ck = chain_key(logo.attributes.get("title") if logo else None) or chain_key(prefix)
        if not ck:
            continue
        price_el = card.css_first("span.font-bold")
        price = parse_price(price_el.text() if price_el else None)
        if price is None:
            continue
        unit_el = price_el.next if price_el else None
        unit_txt = clean(unit_el.text()) if unit_el is not None else ""
        unit_price, unit = parse_unit_price(unit_txt.strip("()"))
        old = None
        for s in card.css("span.text-gray-500"):
            t = clean(s.text())
            if t.startswith("Συνήθως"):
                old = parse_price(t)
        name_el = card.css_first("span.ais-Highlight") or link
        name = clean(name_el.text())
        img = card.css_first('a[href^="/product/"] img')
        ean = code if re.fullmatch(r"\d{8,14}", code) else None
        items.setdefault(f"{ck}:{code}", Item(
            chain=ck, name=name, price=price, old_price=old, ext_id=f"zuper:{code}", url=abs_url(BASE, href),
            image=img.attributes.get("src") if img else None, unit_price=unit_price, unit=unit, ean=ean,
        ).finalize())
    return list(items.values())


class Zuper(Scraper):
    key = "zuper"
    name = "zuper"
    kind = "aggregator"
    homepage = BASE
    needs_browser = True

    def search(self, query: str, limit: int = 40) -> list[Item]:
        url = f"{BASE}/search?PRODUCTS%5Bquery%5D={quote(query)}"
        return parse(browser.render(url, wait_for='a[href^="/product/"]', scroll=False))[: limit * 2]

    def offers(self, max_pages: int = 1) -> list[Item]:
        return [i for i in parse(browser.render(f"{BASE}/most-reduced", wait_for='a[href^="/product/"]')) if i.on_offer]
