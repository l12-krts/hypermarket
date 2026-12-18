"""Watchlist alerts: after each scrape, tell people when something they watch goes on sale or gets a points deal."""
from __future__ import annotations

import hashlib
import logging

from sqlmodel import Session, select

from ..models import Product, User, WatchItem
from .catalog import FRESH_FOR, best_listings, chain_name
from ..models import utcnow
from .push import notify

log = logging.getLogger("hypermarket.alerts")


def _fmt(v: float) -> str:
    return f"{v:.2f}".replace(".", ",") + "€"


def check_watchlist(session: Session) -> int:
    items = session.exec(select(WatchItem)).all()
    if not items:
        return 0
    listings = best_listings(session, list({w.product_id for w in items}))
    sent = 0
    for w in items:
        fresh = [l for l in listings.get(w.product_id, []) if utcnow() - l.seen_at <= FRESH_FOR]
        hits = []
        for l in fresh:
            points = l.deal_type in ("points", "spend_get")
            sale = l.on_offer and not points
            target = w.target_price is not None and l.price <= w.target_price
            if (w.notify_points and points) or (w.notify_sale and sale) or target:
                hits.append(l)
        if not hits:
            continue
        sig = hashlib.sha1("|".join(sorted(f"{l.chain}:{l.price}:{l.deal_text}" for l in hits)).encode()).hexdigest()[:16]
        if sig == w.last_alert_signature:
            continue
        product = session.get(Product, w.product_id)
        user = session.get(User, w.user_id)
        if not product or not user:
            continue
        el = user.lang == "el"
        best = min(hits, key=lambda l: l.price)
        lines = []
        for l in sorted(hits, key=lambda l: l.price)[:3]:
            what = l.deal_text or (f"-{round((l.old_price - l.price) / l.old_price * 100)}%" if l.old_price else "")
            lines.append(f"{chain_name(l.chain)}: {_fmt(l.price)}" + (f" · {what}" if what else ""))
        title = (f"Προσφορά: {product.name}" if el else f"Deal: {product.name}")[:110]
        if any(l.deal_type in ("points", "spend_get") for l in hits):
            title = (f"Πόντοι bonus: {product.name}" if el else f"Bonus points: {product.name}")[:110]
        notify(session, w.user_id, title, "\n".join(lines), url=f"/product/{product.id}", product_id=product.id)
        w.last_alert_signature = sig
        session.add(w)
        session.commit()
        sent += 1
        log.info("alert → user %s: %s (%s)", w.user_id, product.name, best.chain)
    return sent
