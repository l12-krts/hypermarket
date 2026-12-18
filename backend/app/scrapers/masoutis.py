"""masoutis.gr — Angular app, rendered with Chrome. Also serves kritikos-sm.gr, which now redirects here."""
from __future__ import annotations

import re
from urllib.parse import quote

from selectolax.parser import HTMLParser

from .base import Item, Scraper
from .fetch import browser
from .text import abs_url, clean, parse_price, parse_unit_price

BASE = "https://www.masoutis.gr"
_PROMO_IN_NAME = re.compile(r"\(([^)]*(?:%|δώρο|δωρο|\d\s*\+\s*\d|φθηνότερ)[^)]*)\)|(\d+\s*\+\s*\d+\s*(?:γρ\.?|gr|ml)?\s*δώρο)", re.I)


def parse(html: str, offers_page: bool = False) -> list[Item]:
    tree = HTMLParser(html)
    items: dict[str, Item] = {}
    for card in tree.css("div.product"):
        title = card.css_first(".productTitle")
        price_el = card.css_first(".price")
        link = card.css_first("a[href*='/categories/item/']")
        if not title or not price_el or not link:
            continue
        price = parse_price(price_el.text())
        if price is None:
            continue
        href = link.attributes.get("href") or ""
        m = re.search(r"\?(\d+)=", href)
        ext = m.group(1) if m else href.split("?")[0].rsplit("/", 1)[-1]
        if ext in items:
            continue  # the page renders a desktop and a mobile copy of each card
        name = clean(title.text())
        badges = []
        pm = _PROMO_IN_NAME.search(name)
        if pm:
            badges.append(clean(pm.group(1) or pm.group(2)))
        disc = card.css_first(".pDscntPercent")
        if disc and "%" in disc.text():
            badges.append(clean(disc.text()))
        for img in card.css(".reduced-price img"):
            badges.append(clean(img.attributes.get("title") or ""))
        if offers_page and not badges:
            badges.append("Προσφορά")
        unit_el = card.css_first(".priceKg") or card.css_first(".priceKgMob")
        unit_price, unit = parse_unit_price(clean(unit_el.text()) if unit_el else None)
        old_el = card.css_first(".startPriceKg") or card.css_first(".startPrice")
        old = parse_price(old_el.text()) if old_el and old_el.text().strip() else None
        img = card.css_first("img.productImage")
        items[ext] = Item(
            chain="masoutis", name=name, price=price, old_price=old, ext_id=ext, url=abs_url(BASE, href.split("?")[0] + f"?{ext}="),
            image=img.attributes.get("src") if img else None, unit_price=unit_price, unit=unit,
            badges=[b for b in badges if b],
        ).finalize()
    return list(items.values())


class Masoutis(Scraper):
    key = "masoutis"
    name = "Μασούτης"
    homepage = BASE
    needs_browser = True

    def search(self, query: str, limit: int = 40) -> list[Item]:
        html = browser.render(f"{BASE}/categories/index/search?text={quote(query)}", wait_for="div.product .price")
        return parse(html)[:limit]

    def offers(self, max_pages: int = 1) -> list[Item]:
        return parse(browser.render(f"{BASE}/categories/index/prosfores?item=0", wait_for="div.product .price"), offers_page=True)
