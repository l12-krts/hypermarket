"""Publitas — the flipbook host AB, My Market and Thanopoulos use for their weekly flyers."""
from __future__ import annotations

import html as htmllib
import json
import logging
import re

from .base import FlyerInfo
from .fetch import get_html

log = logging.getLogger("hypermarket.publitas")


def publitas_flyer(chain: str, url: str) -> FlyerInfo | None:
    url = re.sub(r"/page/\d+$", "", url.split("?")[0].rstrip("/"))
    try:
        page = get_html(url)
    except Exception as e:  # noqa: BLE001
        log.warning("publitas %s: %s", url, e)
        return None
    title = _meta(page, "og:title") or url.rsplit("/", 1)[-1]
    title = re.sub(r"\s*-\s*(?:Σελίδα|Page)\s*\d+\s*$", "", htmllib.unescape(title)).strip()
    title = re.sub(r"^(?:Super Market Thanopoulos|Eshop My Market|AB)\s*-\s*", "", title).strip() or title
    cover = _meta(page, "og:image")
    pdf = None
    m = re.search(r'"downloadPdfUrl"\s*:\s*("(?:[^"\\]|\\.)*")', page)
    if m:
        pdf = json.loads(m.group(1))
    pages = list(dict.fromkeys(re.findall(r"https://view\.publitas\.com/\d+/\d+/pages/[a-f0-9-]+-at1600\.jpg", page)))
    return FlyerInfo(
        chain=chain, title=title, url=url, embed_url=f"{url}?publitas_embed=embedded",
        cover=htmllib.unescape(cover) if cover else (pages[0] if pages else None), pdf_url=pdf, pages=pages,
    )


def _meta(page: str, prop: str) -> str | None:
    m = re.search(rf'<meta[^>]+property="{re.escape(prop)}"[^>]+content="([^"]*)"', page) or re.search(
        rf'<meta[^>]+content="([^"]*)"[^>]+property="{re.escape(prop)}"', page
    )
    return m.group(1) if m else None
