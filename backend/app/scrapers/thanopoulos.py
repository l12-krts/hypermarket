"""thanopoulos.gr — Next.js app (CSS-module class names), rendered with Chrome."""
from __future__ import annotations

import re
from urllib.parse import parse_qs, quote, urlparse

from selectolax.parser import HTMLParser

from .base import FlyerInfo, Item, Scraper
from .fetch import browser, get_html
from .publitas import publitas_flyer
from .text import abs_url, clean, parse_price, parse_unit_price

BASE = "https://www.thanopoulos.gr"
TILE = 'div[class*="ProductTileV2-module_container"]'


def _img(src: str | None) -> str | None:
    if not src:
        return None
    if src.startswith("/_next/image"):
        u = parse_qs(urlparse(src).query).get("url")
        return u[0] if u else abs_url(BASE, src)
    return abs_url(BASE, src)


def parse(html: str) -> list[Item]:
    tree = HTMLParser(html)
    items: dict[str, Item] = {}
    for c in tree.css(TILE):
        link = c.css_first('a[href*="/products/"]')
        ps = c.css('div[class*="ProductTileV2-module_price"] p')
        name_el = c.css_first('div[class*="ProductTileV2-module_infoContainer"] p')
        if not link or not ps or not name_el:
            continue
        price = old = unit_price = unit = None
        for p in ps:
            cls = p.attributes.get("class") or ""
            txt = clean(p.text())
            if "/" in txt:
                unit_price, unit = parse_unit_price(txt)
            elif "strikethrough" in cls:
                old = parse_price(txt)
            elif price is None:
                price = parse_price(txt)
        if price is None:
            continue
        href = link.attributes.get("href") or ""
        m = re.search(r"-([0-9a-f]{24})/?$", href)
        ext = m.group(1) if m else href.rstrip("/").rsplit("/", 1)[-1]
        badges = [clean(p.text()) for p in c.css('div[class*="OfferLabel"] p')]
        badges = [("-" + b if re.fullmatch(r"\d+%", b) else b) for b in badges if b]
        img = c.css_first("img")
        items.setdefault(ext, Item(
            chain="thanopoulos", name=clean(name_el.text()), price=price, old_price=old, ext_id=ext, url=abs_url(BASE, href),
            image=_img(img.attributes.get("src") if img else None), unit_price=unit_price, unit=unit, badges=badges,
        ).finalize())
    return list(items.values())


class Thanopoulos(Scraper):
    key = "thanopoulos"
    name = "Θανόπουλος"
    homepage = BASE
    needs_browser = True

    def search(self, query: str, limit: int = 40) -> list[Item]:
        return parse(browser.render(f"{BASE}/search/?product={quote(query)}", wait_for=TILE + " p"))[:limit]

    def offers(self, max_pages: int = 1) -> list[Item]:
        return parse(browser.render(f"{BASE}/offers/", wait_for=TILE + " p"))

    def flyers(self) -> list[FlyerInfo]:
        html = get_html(BASE)
        urls = dict.fromkeys(re.findall(r'(https://view\.publitas\.com/super-market-thanopoulos/[^"?\s\\]+)', html))
        urls = list(dict.fromkeys(re.sub(r"/page/\d+$", "", u) for u in urls))[:6]
        return [f for f in (publitas_flyer("thanopoulos", u) for u in urls) if f]
