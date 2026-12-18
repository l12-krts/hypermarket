"""Admin (ADMIN_EMAIL only): who may sign in, scraper health, manual scrapes, card barcode prefixes."""
from __future__ import annotations

import threading

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, func, select

from ..auth import admin_user, is_admin_email
from ..chains import CHAINS
from ..config import get_settings
from ..db import get_session
from ..models import AllowedEmail, CardPrefix, Flyer, Listing, Product, User, iso
from ..scrapers.registry import SCRAPERS
from ..services import runner

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(admin_user)])


class EmailIn(BaseModel):
    email: str
    note: str | None = None


@router.get("/users")
def users(session: Session = Depends(get_session)):
    allowed = session.exec(select(AllowedEmail).order_by(AllowedEmail.added_at)).all()
    signed = {u.email: u for u in session.exec(select(User)).all()}
    admin = get_settings().admin_email
    out = [{"email": admin.lower(), "note": "ADMIN_EMAIL", "admin": True, "signed_up": admin.lower() in signed}] if admin else []
    out += [{"email": a.email, "note": a.note, "admin": False, "signed_up": a.email in signed,
             "last_seen": iso(signed[a.email].last_seen) if a.email in signed else None}
            for a in allowed if not is_admin_email(a.email)]
    return out


@router.post("/users")
def allow(body: EmailIn, session: Session = Depends(get_session)):
    email = body.email.strip().lower()
    if "@" not in email:
        raise HTTPException(400, "not an email address")
    session.merge(AllowedEmail(email=email, note=body.note))
    session.commit()
    return {"ok": True}


@router.delete("/users/{email}")
def disallow(email: str, session: Session = Depends(get_session)):
    row = session.get(AllowedEmail, email.lower())
    if row:
        session.delete(row)
        session.commit()
    return {"ok": True}


@router.get("/sources")
def sources(session: Session = Depends(get_session)):
    counts = dict(session.exec(select(Listing.source, func.count()).group_by(Listing.source)).all())
    return {
        "sources": [{**h, "listings": counts.get(h["key"], 0)} for h in runner.source_health()],
        "totals": {
            "products": session.exec(select(func.count()).select_from(Product)).one(),
            "listings": session.exec(select(func.count()).select_from(Listing)).one(),
            "flyers": session.exec(select(func.count()).select_from(Flyer)).one(),
        },
        "state": runner.state,
        "scrape_time": get_settings().scrape_time,
    }


@router.post("/scrape")
def scrape_all():
    if runner.state["daily_running"]:
        return {"started": False, "reason": "already running"}
    threading.Thread(target=runner.run_daily, daemon=True, name="manual-daily").start()
    return {"started": True}


@router.post("/scrape/{key}")
def scrape_one(key: str):
    if key not in SCRAPERS:
        raise HTTPException(404)

    def go():
        runner.scrape_offers(key)
        runner.scrape_flyers(key)
        from ..scrapers.fetch import browser

        browser.close()

    threading.Thread(target=go, daemon=True, name=f"manual:{key}").start()
    return {"started": True}


class PrefixIn(BaseModel):
    prefix: str
    chain: str


@router.get("/card-prefixes")
def prefixes(session: Session = Depends(get_session)):
    return [{"prefix": p.prefix, "chain": p.chain, "learned": p.learned} for p in session.exec(select(CardPrefix)).all()]


@router.post("/card-prefixes")
def add_prefix(body: PrefixIn, session: Session = Depends(get_session)):
    if body.chain not in CHAINS or not body.prefix.strip():
        raise HTTPException(400, "bad prefix or chain")
    session.merge(CardPrefix(prefix=body.prefix.strip(), chain=body.chain, learned=False))
    session.commit()
    return {"ok": True}


@router.delete("/card-prefixes/{prefix}")
def del_prefix(prefix: str, session: Session = Depends(get_session)):
    row = session.get(CardPrefix, prefix)
    if row:
        session.delete(row)
        session.commit()
    return {"ok": True}
