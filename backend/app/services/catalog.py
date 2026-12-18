"""Storing scraped items: products, listings, daily price points, bonus deals; and reading them back."""
from __future__ import annotations

import hashlib
from collections import defaultdict
from datetime import date, datetime, timedelta

from sqlalchemy import or_
from sqlmodel import Session, col, select

from ..chains import CHAINS
from ..models import Deal, Listing, PricePoint, Product, iso, utcnow
from ..scrapers.base import Item
from ..scrapers.text import extract_size, match_key, search_text

FRESH_FOR = timedelta(days=3)  # listings older than this are shown as stale
SOURCE_RANK = {"chain": 0, "aggregator": 1, "gov": 2}
LOYALTY_DEALS = {"points", "spend_get", "multibuy"}


def ingest(session: Session, items: list[Item], source: str) -> int:
    """Upsert items from one source. Returns how many listings were written."""
    today = date.today()
    now = utcnow()
    products: dict[str, Product] = {}
    n = 0
    for it in items:
        if not it.name or it.price is None or it.price <= 0:
            continue
        key = match_key(it.name, it.ean)
        prod = products.get(key) or session.exec(select(Product).where(Product.match_key == key)).first()
        if prod is None and it.ean:  # same product first seen by name, now with an ean
            prod = session.exec(select(Product).where(Product.match_key == match_key(it.name))).first()
        if prod is None:
            prod = Product(name=it.name, match_key=key, search_text=search_text(f"{it.brand or ''} {it.name}"),
                           brand=it.brand, size=extract_size(it.name), ean=it.ean, image=it.image, category=it.category)
            session.add(prod)
            session.flush()
        else:
            changed = False
            for attr in ("image", "brand", "ean", "category"):
                if getattr(prod, attr) is None and getattr(it, attr):
                    setattr(prod, attr, getattr(it, attr))
                    changed = True
            if it.image and source == it.chain and prod.image != it.image:  # a chain's own photo beats an aggregator's
                prod.image, changed = it.image, True
            if changed:
                prod.updated_at = now
                session.add(prod)
        products[key] = prod

        lst = session.exec(select(Listing).where(Listing.chain == it.chain, Listing.source == source,
                                                 Listing.ext_id == it.ext_id)).first()
        deal = it.deal
        values = dict(
            product_id=prod.id, name=it.name, url=it.url, image=it.image, price=it.price, old_price=it.old_price,
            unit_price=it.unit_price, unit=it.unit, on_offer=it.on_offer, deal_type=deal.type if deal else None,
            deal_text=deal.text if deal else None, points_value=deal.points_value if deal else None,
            points=deal.points if deal else None, seen_at=now,
        )
        if lst is None:
            lst = Listing(chain=it.chain, source=source, ext_id=it.ext_id, **values)
        else:
            for k, v in values.items():
                setattr(lst, k, v)
        session.add(lst)
        session.flush()

        pp = session.exec(select(PricePoint).where(PricePoint.listing_id == lst.id, PricePoint.day == today)).first()
        if pp is None:
            session.add(PricePoint(listing_id=lst.id, day=today, price=it.price, old_price=it.old_price,
                                   deal_text=deal.text if deal else None))
        else:
            pp.price, pp.old_price, pp.deal_text = it.price, it.old_price, deal.text if deal else None
            session.add(pp)

        if deal and deal.type in LOYALTY_DEALS:
            sig = hashlib.sha1(f"{it.chain}|{prod.id}|{deal.text}".encode()).hexdigest()[:20]
            d = session.exec(select(Deal).where(Deal.chain == it.chain, Deal.signature == sig)).first()
            if d is None:
                d = Deal(chain=it.chain, signature=sig, deal_type=deal.type, title=it.name, text=deal.text,
                         product_id=prod.id, url=it.url, image=it.image)
            d.points_value, d.points, d.spend_threshold = deal.points_value, deal.points, deal.spend_threshold
            d.title, d.url, d.image = it.name, it.url or d.url, it.image or d.image
            d.price, d.old_price, d.last_seen = it.price, it.old_price, now
            session.add(d)
        n += 1
    session.commit()
    return n


# ── Reading ──────────────────────────────────────────────────────────────


def best_listings(session: Session, product_ids: list[int]) -> dict[int, list[Listing]]:
    """For each product, one listing per chain: the freshest, preferring the chain's own e-shop."""
    if not product_ids:
        return {}
    rows = session.exec(select(Listing).where(col(Listing.product_id).in_(product_ids))).all()
    by: dict[int, dict[str, Listing]] = defaultdict(dict)
    for l in rows:
        cur = by[l.product_id].get(l.chain)
        if cur is None or _rank(l) < _rank(cur):
            by[l.product_id][l.chain] = l
    return {pid: sorted(d.values(), key=lambda x: x.price) for pid, d in by.items()}


def _rank(l: Listing) -> tuple:
    stale = (utcnow() - l.seen_at) > FRESH_FOR
    own = 0 if l.source == l.chain else 1
    return (stale, -l.seen_at.date().toordinal(), own)


def listing_json(l: Listing) -> dict:
    return {
        "id": l.id, "chain": l.chain, "source": l.source, "price": l.price, "old_price": l.old_price,
        "unit_price": l.unit_price, "unit": l.unit, "url": l.url, "on_offer": l.on_offer, "deal_type": l.deal_type,
        "deal_text": l.deal_text, "points": l.points, "points_value": l.points_value,
        "seen_at": iso(l.seen_at), "stale": (utcnow() - l.seen_at) > FRESH_FOR,
    }


def product_json(p: Product, listings: list[Listing] | None = None) -> dict:
    listings = listings or []
    fresh = [l for l in listings if (utcnow() - l.seen_at) <= FRESH_FOR] or listings
    best = min(fresh, key=lambda l: l.price) if fresh else None
    return {
        "id": p.id, "name": p.name, "brand": p.brand, "size": p.size, "ean": p.ean, "image": p.image or next(
            (l.image for l in listings if l.image), None), "category": p.category,
        "best_price": best.price if best else None, "best_chain": best.chain if best else None,
        "on_offer": any(l.on_offer for l in fresh), "chains": len({l.chain for l in fresh}),
        "listings": [listing_json(l) for l in listings],
    }


def search_products(session: Session, query: str, limit: int = 60) -> list[dict]:
    tokens = [t for t in search_text(query).split() if t]
    if not tokens:
        return []
    stmt = select(Product)
    for t in tokens:
        stmt = stmt.where(col(Product.search_text).contains(t))
    prods = session.exec(stmt.limit(400)).all()
    if not prods and len(tokens) > 1:  # loosen: any token
        stmt = select(Product).where(or_(*[col(Product.search_text).contains(t) for t in tokens]))
        prods = session.exec(stmt.limit(400)).all()
    ls = best_listings(session, [p.id for p in prods])
    out = [product_json(p, ls.get(p.id, [])) for p in prods if ls.get(p.id)]
    q0 = tokens[0]
    out.sort(key=lambda d: (
        not search_text(d["name"]).startswith(q0) and f" {q0}" not in f" {search_text(d['name'])}",
        -min(d["chains"], 4), d["best_price"] or 1e9,
    ))
    return out[:limit]


def product_detail(session: Session, pid: int) -> dict | None:
    p = session.get(Product, pid)
    if not p:
        return None
    ls = best_listings(session, [pid]).get(pid, [])
    d = product_json(p, ls)
    all_ids = [l.id for l in session.exec(select(Listing).where(Listing.product_id == pid)).all()]
    lst_chain = {l.id: l.chain for l in session.exec(select(Listing).where(Listing.product_id == pid)).all()}
    since = date.today() - timedelta(days=120)
    pts = session.exec(select(PricePoint).where(col(PricePoint.listing_id).in_(all_ids), PricePoint.day >= since)
                       .order_by(PricePoint.day)).all() if all_ids else []
    hist: dict[str, dict[str, float]] = defaultdict(dict)
    for pt in pts:
        ch = lst_chain[pt.listing_id]
        day = pt.day.isoformat()
        hist[ch][day] = min(hist[ch].get(day, 1e9), pt.price)
    d["history"] = {ch: [{"day": k, "price": v} for k, v in sorted(days.items())] for ch, days in hist.items()}
    return d


def offers_feed(session: Session, chain: str | None = None, kind: str | None = None, limit: int = 120, offset: int = 0) -> list[dict]:
    since = utcnow() - timedelta(days=2)
    stmt = select(Listing).where(Listing.on_offer == True, Listing.seen_at >= since)  # noqa: E712
    if chain:
        stmt = stmt.where(Listing.chain == chain)
    if kind == "points":
        stmt = stmt.where(col(Listing.deal_type).in_(["points", "spend_get"]))
    elif kind:
        stmt = stmt.where(Listing.deal_type == kind)
    rows = session.exec(stmt.order_by(col(Listing.seen_at).desc()).limit(2000)).all()
    seen: set[tuple[int, str]] = set()
    uniq = []
    for l in rows:
        if (l.product_id, l.chain) in seen:
            continue
        seen.add((l.product_id, l.chain))
        uniq.append(l)

    def score(l: Listing) -> float:
        if l.old_price:
            return (l.old_price - l.price) / l.old_price
        return {"spend_get": 0.3, "points": 0.25, "multibuy": 0.45, "percent": 0.2}.get(l.deal_type or "", 0.05)

    uniq.sort(key=score, reverse=True)
    page = uniq[offset: offset + limit]
    prods = {p.id: p for p in session.exec(select(Product).where(col(Product.id).in_([l.product_id for l in page]))).all()}
    return [{**listing_json(l), "product": {"id": l.product_id, "name": prods[l.product_id].name if l.product_id in prods else l.name,
                                             "image": (prods.get(l.product_id) and prods[l.product_id].image) or l.image}}
            for l in page]


def deals_feed(session: Session, chain: str | None = None, weeks_back: int = 0) -> list[dict]:
    """Loyalty / bonus-points deals. weeks_back=0 → this week's (seen in the last 7 days)."""
    end = utcnow() - timedelta(days=7 * weeks_back)
    start = end - timedelta(days=7)
    stmt = select(Deal).where(Deal.last_seen >= start, Deal.first_seen <= end, col(Deal.deal_type).in_(["points", "spend_get"]))
    if chain:
        stmt = stmt.where(Deal.chain == chain)
    rows = session.exec(stmt.order_by(col(Deal.last_seen).desc()).limit(500)).all()
    return [{
        "id": d.id, "chain": d.chain, "type": d.deal_type, "title": d.title, "text": d.text, "product_id": d.product_id,
        "url": d.url, "image": d.image, "points": d.points, "points_value": d.points_value,
        "spend_threshold": d.spend_threshold, "price": d.price, "old_price": d.old_price,
        "first_seen": iso(d.first_seen), "last_seen": iso(d.last_seen),
        "active": (utcnow() - d.last_seen) < timedelta(days=2),
    } for d in rows]


def chain_name(key: str) -> str:
    c = CHAINS.get(key)
    return c.name if c else key


def stale_cutoff() -> datetime:
    return utcnow() - FRESH_FOR
