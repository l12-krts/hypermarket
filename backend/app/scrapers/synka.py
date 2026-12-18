"""synka-sm.gr (ΣΥΝ.ΚΑ, Crete) — WordPress offers pages, no online shop. Server-rendered, plain HTTP."""
from __future__ import annotations

import json
import re
from urllib.parse import unquote

from selectolax.parser import HTMLParser

from .base import FlyerInfo, Item, Scraper
from .fetch import get_html
from .text import clean, parse_price, parse_unit_price

BASE = "https://www.synka-sm.gr"


def parse(html: str) -> list[Item]:
    tree = HTMLParser(html)
    items: list[Item] = []
    for art in tree.css("article[class*='offer_id_']"):
        cls = art.attributes.get("class") or ""
        oid = next((c.split("_")[-1] for c in cls.split() if c.startswith("offer_id_")), None)
        price_el = art.css_first(".current-new")
        title = art.css_first(".product-title")
        if not oid or not price_el or not title:
            continue
        price = parse_price(price_el.text())
        if price is None:
            continue
        old_el = art.css_first(".deleted")
        sub = art.css_first(".subtitle")
        name = clean(f"{title.text()} {sub.text() if sub else ''}")
        unit_el = art.css_first(".unit-prices")
        unit_price, unit = parse_unit_price(clean(unit_el.text()) if unit_el else None)
        badges = [clean(s.text()) for s in art.css(".percentage span, .middle-info .blue-wrapper")]
        frm, to = art.css_first(".from-date"), art.css_first(".to-date")
        if frm and to:
            badges.append(f"{clean(frm.text())} – {clean(to.text())}")
        img = art.css_first(".featured-image img")
        items.append(Item(
            chain="synka", name=name, price=price, old_price=parse_price(old_el.text()) if old_el else None, ext_id=oid,
            url=f"{BASE}/offers/?tab=weekly", image=img.attributes.get("src") if img else None,
            unit_price=unit_price, unit=unit, badges=[b for b in badges if b], on_offer=True,
        ).finalize())
    return items


class Synka(Scraper):
    key = "synka"
    name = "ΣΥΝ.ΚΑ"
    homepage = BASE

    def offers(self, max_pages: int = 3) -> list[Item]:
        out: dict[str, Item] = {}
        for tab in ("weekly", None):
            for page in range(1, max_pages + 1):
                params = {k: v for k, v in {"tab": tab, "paged": page if page > 1 else None}.items() if v}
                batch = [i for i in parse(get_html(f"{BASE}/offers/", params=params or None)) if i.ext_id not in out]
                if not batch:
                    break
                out.update({i.ext_id: i for i in batch})
        return list(out.values())

    def flyers(self) -> list[FlyerInfo]:
        """The brochure page is a dFlip flipbook; its page images sit in `option_df_<id> = {...source: [...]}`."""
        html = get_html(f"{BASE}/brochure/")
        out = []
        for m in re.finditer(r"option_df_(\d+)\s*=\s*(\{.*?\});", html, re.S):
            try:
                opts = json.loads(m.group(2))
            except ValueError:
                continue
            src = opts.get("source")
            pages = src if isinstance(src, list) else []
            pdf = src if isinstance(src, str) else None
            if not pages and not pdf:
                continue
            # page file names look like "Ν.18-26.11-09.12_p1-1.jpg" → issue 18, valid 26.11–09.12
            dm = re.search(r"(\d{1,2}\.\d{1,2})-(\d{1,2}\.\d{1,2})_p", unquote(pages[0]) if pages else "")
            title = f"Φυλλάδιο {dm.group(1)} – {dm.group(2)}" if dm else "Φυλλάδιο ΣΥΝ.ΚΑ"
            out.append(FlyerInfo(chain="synka", title=title, url=f"{BASE}/brochure/#df_{m.group(1)}",
                                 embed_url=f"{BASE}/brochure/", cover=pages[0] if pages else None, pdf_url=pdf, pages=pages))
        return out
