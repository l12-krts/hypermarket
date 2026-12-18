"""ab.gr — Next.js app, rendered with Chrome. Product tiles use stable data-testid hooks."""
from __future__ import annotations

import re
from urllib.parse import quote

from selectolax.parser import HTMLParser

from .base import FlyerInfo, Item, Scraper
from .fetch import browser
from .publitas import publitas_flyer
from .text import abs_url, clean, parse_price

BASE = "https://www.ab.gr"


def _aria_price(node) -> float | None:
    """'Νέα τιμή: 5 ευρώ και 64 λεπτά' → 5.64"""
    if node is None:
        return None
    label = node.attributes.get("aria-label") or ""
    m = re.search(r"(\d+)\s*ευρώ(?:\s*και\s*(\d+)\s*λεπτ)?", label)
    if m:
        return round(int(m.group(1)) + int(m.group(2) or 0) / 100, 2)
    txt = node.text(strip=True)
    m = re.fullmatch(r"€?(\d+)(\d{2})", txt.replace(",", ""))
    if m and "," not in txt:  # "€564" = €5.64 rendered as € 5 <sup>64</sup>
        return float(f"{m.group(1)}.{m.group(2)}")
    return parse_price(txt if "€" in txt else txt + "€")


def _thumb(src: str | None) -> str | None:
    """AB serves 300-400 KB originals; ask its image CDN for a 300px rendition."""
    if not src or src.startswith("data:"):
        return None
    return src.split("?")[0] + "?imwidth=300"


def parse(html: str) -> list[Item]:
    tree = HTMLParser(html)
    items: dict[str, Item] = {}
    for b in tree.css('[data-testid="product-block"]'):
        pid = b.css_first('[data-testid="product-id"]')
        link = b.css_first('[data-testid="product-block-image-link"]')
        price = _aria_price(b.css_first('[data-testid="product-block-price"]'))
        if not link or price is None:
            continue
        ext = clean(pid.text()) if pid else (link.attributes.get("href") or "").rsplit("/", 1)[-1]
        if ext in items:
            continue
        brand = b.css_first('[data-testid="product-brand"]')
        pname = b.css_first('[data-testid="product-name"]')
        name = clean(f"{brand.text() if brand else ''} {pname.text() if pname else ''}").lstrip("- ") or clean(link.attributes.get("aria-label"))
        old = _aria_price(b.css_first('[data-testid="product-block-old-price"]'))
        ppu = b.css_first('[data-testid="product-block-price-per-unit"]')
        unit_price = _aria_price(ppu)
        unit = None
        if ppu is not None:
            lab = ppu.attributes.get("aria-label") or ppu.text()
            unit = "kg" if "κιλ" in lab else "lt" if "λιτ" in lab else "τεμ" if "τεμ" in lab else None
        badges = [clean(t.text()) for t in b.css('[data-testid="tag-promo-label"]')]
        img = b.css_first('[data-testid="product-block-image"]')
        items[ext] = Item(
            chain="ab", name=name, price=price, old_price=old, ext_id=ext, url=abs_url(BASE, link.attributes.get("href")),
            image=_thumb(img.attributes.get("src") if img else None), unit_price=unit_price, unit=unit,
            brand=clean(brand.text()) if brand else None, badges=[x for x in badges if x],
        ).finalize()
    return list(items.values())


class AB(Scraper):
    key = "ab"
    name = "ΑΒ Βασιλόπουλος"
    homepage = BASE
    needs_browser = True

    def search(self, query: str, limit: int = 40) -> list[Item]:
        html = browser.render(f"{BASE}/search?q={quote(query)}", wait_for='[data-testid="product-block"]')
        return parse(html)[:limit]

    def offers(self, max_pages: int = 3) -> list[Item]:
        out: dict[str, Item] = {}
        for page in range(max_pages):
            url = f"{BASE}/search/promotions" + (f"?pageNumber={page}" if page else "")
            batch = parse(browser.render(url, wait_for='[data-testid="product-block"]'))
            new = [i for i in batch if i.ext_id not in out]
            if not new:
                break
            out.update({i.ext_id: i for i in new})
        return list(out.values())

    def flyers(self) -> list[FlyerInfo]:
        html = browser.render(f"{BASE}/promotions/leaflet", wait=14, wait_for="iframe[src*='publitas']")
        urls = dict.fromkeys(re.findall(r'(https://view\.publitas\.com/ab-gr/[\w-]+)', html))
        return [f for f in (publitas_flyer("ab", u) for u in urls) if f]
