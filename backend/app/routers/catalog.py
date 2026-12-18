"""Prices, offers, bonus deals and flyers. Everything is served from the cache the scrapers fill."""
from __future__ import annotations

import logging
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, col, select

from ..auth import current_user
from ..chains import CHAINS, chains_json
from ..config import get_settings
from ..db import get_session
from ..models import Flyer, Product, iso, utcnow
from ..scrapers.fetch import http
from ..services import catalog, runner
from ..services.catalog import best_listings, product_json

router = APIRouter(prefix="/api", tags=["catalog"], dependencies=[Depends(current_user)])
log = logging.getLogger("hypermarket.api")


@router.get("/chains")
def chains():
    return chains_json()


@router.get("/status")
def status():
    s = get_settings()
    last = runner.last_daily_finished()
    return {
        "scrape_time": s.scrape_time, "timezone": s.timezone, "last_scrape": last and iso(last),
        "daily_running": runner.state["daily_running"], "daily_progress": runner.state["daily_progress"],
    }


@router.get("/search")
def search(q: str = Query(min_length=1, max_length=80), live: bool = True, session: Session = Depends(get_session)):
    results = catalog.search_products(session, q)
    status = runner.start_live_search(q) if live else runner.search_status(q)
    return {"query": q, "status": status, "results": results}


@router.get("/products/{pid}")
def product(pid: int, session: Session = Depends(get_session)):
    d = catalog.product_detail(session, pid)
    if not d:
        raise HTTPException(404, "product not found")
    return d


@router.get("/products/by-ean/{ean}")
def by_ean(ean: str, session: Session = Depends(get_session)):
    """For the in-store barcode scanner. Looks up the EAN locally, then by name via Open Food Facts."""
    ean = "".join(ch for ch in ean if ch.isdigit())
    if not 8 <= len(ean) <= 14:
        raise HTTPException(400, "not an EAN/UPC barcode")
    prod = session.exec(select(Product).where(Product.ean == ean)).first()
    if prod:
        ls = best_listings(session, [prod.id]).get(prod.id, [])
        return {"status": "found", "product": product_json(prod, ls)}
    name = None
    try:
        r = http().get(f"https://world.openfoodfacts.org/api/v2/product/{ean}.json",
                       params={"fields": "product_name,product_name_el,brands,quantity"}, timeout=8)
        if r.status_code == 200 and r.json().get("status") == 1:
            p = r.json()["product"]
            base = p.get("product_name_el") or p.get("product_name") or ""
            brand = (p.get("brands") or "").split(",")[0].strip()
            name = " ".join(x for x in [brand, base, p.get("quantity") or ""] if x).strip() or None
    except Exception as e:  # noqa: BLE001
        log.info("openfoodfacts lookup failed: %s", e)
    query = name or ean
    status = runner.start_live_search(query)
    return {"status": "searching", "query": query, "name": name, "live": status,
            "results": catalog.search_products(session, query, limit=10) if name else []}


@router.get("/offers")
def offers(chain: str | None = None, kind: str | None = None, offset: int = 0, limit: int = Query(60, le=200),
           session: Session = Depends(get_session)):
    return catalog.offers_feed(session, chain=chain, kind=kind, limit=limit, offset=offset)


@router.get("/deals")
def deals(chain: str | None = None, weeks_back: int = Query(0, ge=0, le=26), session: Session = Depends(get_session)):
    return catalog.deals_feed(session, chain=chain, weeks_back=weeks_back)


@router.get("/flyers")
def flyers(chain: str | None = None, archive: bool = False, session: Session = Depends(get_session)):
    current_since = utcnow() - timedelta(days=3)
    stmt = select(Flyer)
    if chain:
        stmt = stmt.where(Flyer.chain == chain)
    stmt = stmt.where(Flyer.last_seen < current_since) if archive else stmt.where(Flyer.last_seen >= current_since)
    rows = session.exec(stmt.order_by(col(Flyer.first_seen).desc()).limit(200)).all()
    return [{
        "id": f.id, "chain": f.chain, "chain_name": CHAINS[f.chain].name if f.chain in CHAINS else f.chain,
        "title": f.title, "url": f.url, "embed_url": f.embed_url, "cover": f.cover, "pdf_url": f.pdf_url,
        "pages": f.pages or [], "first_seen": iso(f.first_seen), "last_seen": iso(f.last_seen),
        "current": f.last_seen >= current_since,
    } for f in rows]
