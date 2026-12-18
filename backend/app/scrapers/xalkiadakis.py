"""xalkiadakis.gr — server-rendered (Laravel Livewire). Offers live under /label/* (hot, 1+1, 2+1, price cuts)."""
from __future__ import annotations

from selectolax.parser import HTMLParser

from .base import FlyerInfo, Item, Scraper
from .fetch import get_html
from .text import abs_url, clean, parse_price, parse_unit_price

BASE = "https://xalkiadakis.gr"
OFFER_LABELS = ["hot", "11", "21", "meiosi-timon"]


def parse(html: str) -> list[Item]:
    tree = HTMLParser(html)
    items: list[Item] = []
    for card in tree.css("div.product-card"):
        link = card.css_first("a.product-title-link")
        price_el = card.css_first(".price")
        if not link or not price_el:
            continue
        price = parse_price(price_el.text())
        if price is None:
            continue
        old_el = card.css_first(".sale-price del")
        old = parse_price(old_el.text()) if old_el else None
        unit_el = card.css_first(".selling-unit-price span")
        unit_price, unit = parse_unit_price(clean(unit_el.text()) if unit_el else None)
        badges = [clean(i.attributes.get("title") or "") for i in card.css("img.product-label-image")]
        pct = card.css_first(".percentage")
        if pct:
            badges.insert(0, clean(pct.text()))
        brand = card.css_first(".product-brand-title")
        img = card.css_first("img.product-image")
        href = link.attributes.get("href") or ""
        items.append(Item(
            chain="xalkiadakis", name=clean(link.text()), price=price, old_price=old,
            ext_id=href.rstrip("/").rsplit("/", 1)[-1], url=href, image=img.attributes.get("src") if img else None,
            unit_price=unit_price, unit=unit, brand=clean(brand.text()) or None if brand else None,
            badges=list(dict.fromkeys(b for b in badges if b)),
        ).finalize())
    return items


class Xalkiadakis(Scraper):
    key = "xalkiadakis"
    name = "Χαλκιαδάκης"
    homepage = BASE

    def search(self, query: str, limit: int = 40) -> list[Item]:
        return parse(get_html(f"{BASE}/search", params={"sq": query}))[:limit]

    def offers(self, max_pages: int = 2) -> list[Item]:
        out: dict[str, Item] = {}
        for label in OFFER_LABELS:
            for page in range(1, max_pages + 1):
                batch = parse(get_html(f"{BASE}/label/{label}", params={"page": page} if page > 1 else None))
                if not batch:
                    break
                for it in batch:
                    out.setdefault(it.ext_id, it)
        return list(out.values())

    def flyers(self) -> list[FlyerInfo]:
        tree = HTMLParser(get_html(f"{BASE}/filladio"))
        pages = []
        for img in tree.css("img"):
            src = img.attributes.get("src") or ""
            if "/uploads/5.FYLLADIO/" in src:
                pages.append(abs_url(BASE, src))
        pages = list(dict.fromkeys(pages))
        if not pages:
            return []
        title = clean(tree.css_first("title").text()) if tree.css_first("title") else "Φυλλάδιο"
        return [FlyerInfo(chain="xalkiadakis", title=title.split("|")[0].strip() or "Φυλλάδιο", url=f"{BASE}/filladio",
                          embed_url=f"{BASE}/filladio", cover=pages[0], pages=pages)]
