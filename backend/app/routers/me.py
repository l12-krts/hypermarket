"""Per-person data: watchlist, loyalty cards, shopping lists, notifications, push subscriptions."""
from __future__ import annotations

import re

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session, col, delete, select

from ..auth import current_user
from ..chains import CHAINS
from ..db import get_session
from ..models import (CardPrefix, ListItem, LoyaltyCard, Notification, Product, PushSubscription, ShoppingList,
                      User, WatchItem, iso)
from ..services import basket
from ..services.catalog import best_listings, product_json
from ..services.push import vapid_keys

router = APIRouter(prefix="/api", tags=["me"])


# ── Watchlist ────────────────────────────────────────────────────────────


class WatchIn(BaseModel):
    product_id: int
    target_price: float | None = None
    notify_sale: bool = True
    notify_points: bool = True


@router.get("/watchlist")
def watchlist(user: User = Depends(current_user), session: Session = Depends(get_session)):
    items = session.exec(select(WatchItem).where(WatchItem.user_id == user.id).order_by(col(WatchItem.created_at).desc())).all()
    prods = {p.id: p for p in session.exec(select(Product).where(col(Product.id).in_([w.product_id for w in items]))).all()}
    ls = best_listings(session, list(prods))
    return [{
        "id": w.id, "target_price": w.target_price, "notify_sale": w.notify_sale, "notify_points": w.notify_points,
        "created_at": iso(w.created_at), "product": product_json(prods[w.product_id], ls.get(w.product_id, [])),
    } for w in items if w.product_id in prods]


@router.post("/watchlist")
def watch(body: WatchIn, user: User = Depends(current_user), session: Session = Depends(get_session)):
    if not session.get(Product, body.product_id):
        raise HTTPException(404, "product not found")
    w = session.exec(select(WatchItem).where(WatchItem.user_id == user.id, WatchItem.product_id == body.product_id)).first()
    w = w or WatchItem(user_id=user.id, product_id=body.product_id)
    w.target_price, w.notify_sale, w.notify_points = body.target_price, body.notify_sale, body.notify_points
    session.add(w)
    session.commit()
    session.refresh(w)
    return {"id": w.id}


@router.delete("/watchlist/{wid}")
def unwatch(wid: int, user: User = Depends(current_user), session: Session = Depends(get_session)):
    w = session.get(WatchItem, wid)
    if not w or w.user_id != user.id:
        raise HTTPException(404)
    session.delete(w)
    session.commit()
    return {"ok": True}


# ── Loyalty cards ────────────────────────────────────────────────────────


class CardIn(BaseModel):
    chain: str
    number: str
    format: str = "code128"
    label: str | None = None


class DetectIn(BaseModel):
    number: str
    format: str | None = None


def card_json(c: LoyaltyCard) -> dict:
    return {"id": c.id, "chain": c.chain, "number": c.number, "format": c.format, "label": c.label, "position": c.position}


def detect_chain(session: Session, number: str) -> str | None:
    digits = re.sub(r"\s", "", number)
    for p in sorted(session.exec(select(CardPrefix)).all(), key=lambda p: -len(p.prefix)):
        if digits.startswith(p.prefix):
            return p.chain
    return None


@router.get("/cards")
def cards(user: User = Depends(current_user), session: Session = Depends(get_session)):
    rows = session.exec(select(LoyaltyCard).where(LoyaltyCard.user_id == user.id).order_by(LoyaltyCard.position, LoyaltyCard.id)).all()
    return [card_json(c) for c in rows]


@router.post("/cards/detect")
def detect(body: DetectIn, user: User = Depends(current_user), session: Session = Depends(get_session)):
    return {"chain": detect_chain(session, body.number)}


@router.post("/cards")
def add_card(body: CardIn, user: User = Depends(current_user), session: Session = Depends(get_session)):
    number = body.number.strip()
    if not number:
        raise HTTPException(400, "empty card number")
    chain = body.chain if body.chain in CHAINS else "other"
    n = len(session.exec(select(LoyaltyCard).where(LoyaltyCard.user_id == user.id)).all())
    card = LoyaltyCard(user_id=user.id, chain=chain, number=number, format=body.format, label=body.label, position=n)
    session.add(card)
    # Learn the chain's prefix from numeric cards so the next scan of the same card type is recognised.
    digits = re.sub(r"\s", "", number)
    if chain != "other" and digits.isdigit() and len(digits) >= 10:
        prefix = digits[:6]
        existing = session.get(CardPrefix, prefix)
        if existing is None:
            session.add(CardPrefix(prefix=prefix, chain=chain, learned=True))
        elif existing.learned and existing.chain != chain:
            session.delete(existing)  # ambiguous: two chains share it
    session.commit()
    session.refresh(card)
    return card_json(card)


class CardPatch(BaseModel):
    label: str | None = None
    chain: str | None = None
    position: int | None = None


@router.patch("/cards/{cid}")
def edit_card(cid: int, body: CardPatch, user: User = Depends(current_user), session: Session = Depends(get_session)):
    c = session.get(LoyaltyCard, cid)
    if not c or c.user_id != user.id:
        raise HTTPException(404)
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(c, k, v)
    session.add(c)
    session.commit()
    return card_json(c)


@router.delete("/cards/{cid}")
def delete_card(cid: int, user: User = Depends(current_user), session: Session = Depends(get_session)):
    c = session.get(LoyaltyCard, cid)
    if not c or c.user_id != user.id:
        raise HTTPException(404)
    session.delete(c)
    session.commit()
    return {"ok": True}


# ── Shopping lists ───────────────────────────────────────────────────────


def _own_list(session: Session, user: User, lid: int) -> ShoppingList:
    sl = session.get(ShoppingList, lid)
    if not sl or sl.user_id != user.id:
        raise HTTPException(404)
    return sl


def _default_list(session: Session, user: User) -> ShoppingList:
    sl = session.exec(select(ShoppingList).where(ShoppingList.user_id == user.id).order_by(ShoppingList.id)).first()
    if sl is None:
        sl = ShoppingList(user_id=user.id, name="Λίστα αγορών")
        session.add(sl)
        session.commit()
        session.refresh(sl)
    return sl


def list_json(session: Session, sl: ShoppingList) -> dict:
    items = session.exec(select(ListItem).where(ListItem.list_id == sl.id).order_by(ListItem.checked, ListItem.position, ListItem.id)).all()
    pids = [i.product_id for i in items if i.product_id]
    prods = {p.id: p for p in session.exec(select(Product).where(col(Product.id).in_(pids))).all()} if pids else {}
    ls = best_listings(session, pids)
    return {"id": sl.id, "name": sl.name, "items": [{
        "id": i.id, "text": i.text, "qty": i.qty, "checked": i.checked,
        "product": product_json(prods[i.product_id], ls.get(i.product_id, [])) if i.product_id in prods else None,
    } for i in items]}


@router.get("/lists")
def lists(user: User = Depends(current_user), session: Session = Depends(get_session)):
    _default_list(session, user)
    rows = session.exec(select(ShoppingList).where(ShoppingList.user_id == user.id).order_by(ShoppingList.id)).all()
    return [list_json(session, sl) for sl in rows]


class ItemIn(BaseModel):
    text: str | None = None
    product_id: int | None = None
    qty: float = 1


@router.post("/lists/{lid}/items")
def add_item(lid: int, body: ItemIn, user: User = Depends(current_user), session: Session = Depends(get_session)):
    sl = _default_list(session, user) if lid == 0 else _own_list(session, user, lid)
    text = (body.text or "").strip()
    if body.product_id:
        p = session.get(Product, body.product_id)
        if not p:
            raise HTTPException(404, "product not found")
        text = text or p.name
        existing = session.exec(select(ListItem).where(ListItem.list_id == sl.id, ListItem.product_id == p.id,
                                                       ListItem.checked == False)).first()  # noqa: E712
        if existing:
            existing.qty += body.qty
            session.add(existing)
            session.commit()
            return list_json(session, sl)
    if not text:
        raise HTTPException(400, "empty item")
    session.add(ListItem(list_id=sl.id, product_id=body.product_id, text=text, qty=body.qty))
    session.commit()
    return list_json(session, sl)


class ItemPatch(BaseModel):
    qty: float | None = None
    checked: bool | None = None
    text: str | None = None
    product_id: int | None = None


@router.patch("/lists/{lid}/items/{iid}")
def edit_item(lid: int, iid: int, body: ItemPatch, user: User = Depends(current_user), session: Session = Depends(get_session)):
    sl = _own_list(session, user, lid)
    it = session.get(ListItem, iid)
    if not it or it.list_id != sl.id:
        raise HTTPException(404)
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(it, k, v)
    if it.qty <= 0:
        session.delete(it)
    else:
        session.add(it)
    session.commit()
    return list_json(session, sl)


@router.delete("/lists/{lid}/items/{iid}")
def delete_item(lid: int, iid: int, user: User = Depends(current_user), session: Session = Depends(get_session)):
    sl = _own_list(session, user, lid)
    it = session.get(ListItem, iid)
    if it and it.list_id == sl.id:
        session.delete(it)
        session.commit()
    return list_json(session, sl)


@router.post("/lists/{lid}/clear-checked")
def clear_checked(lid: int, user: User = Depends(current_user), session: Session = Depends(get_session)):
    sl = _own_list(session, user, lid)
    session.exec(delete(ListItem).where(ListItem.list_id == sl.id, ListItem.checked == True))  # noqa: E712
    session.commit()
    return list_json(session, sl)


@router.get("/lists/{lid}/optimize")
def optimize(lid: int, user: User = Depends(current_user), session: Session = Depends(get_session)):
    sl = _own_list(session, user, lid)
    items = session.exec(select(ListItem).where(ListItem.list_id == sl.id, ListItem.checked == False)).all()  # noqa: E712
    lines = [(i.product_id, i.qty) for i in items if i.product_id]
    res = basket.optimize(session, lines)
    res["unlinked"] = [i.text for i in items if not i.product_id]
    return res


# ── Notifications & push ─────────────────────────────────────────────────


@router.get("/notifications")
def notifications(user: User = Depends(current_user), session: Session = Depends(get_session)):
    rows = session.exec(select(Notification).where(Notification.user_id == user.id).order_by(col(Notification.created_at).desc()).limit(100)).all()
    return [{"id": n.id, "title": n.title, "body": n.body, "url": n.url, "read": n.read, "created_at": iso(n.created_at)} for n in rows]


@router.post("/notifications/read")
def mark_read(user: User = Depends(current_user), session: Session = Depends(get_session)):
    for n in session.exec(select(Notification).where(Notification.user_id == user.id, Notification.read == False)).all():  # noqa: E712
        n.read = True
        session.add(n)
    session.commit()
    return {"ok": True}


@router.get("/push/key")
def push_key():
    return {"key": vapid_keys()[0]}


class SubIn(BaseModel):
    endpoint: str
    keys: dict[str, str]


@router.post("/push/subscribe")
def subscribe(body: SubIn, user: User = Depends(current_user), session: Session = Depends(get_session)):
    sub = session.exec(select(PushSubscription).where(PushSubscription.endpoint == body.endpoint)).first()
    sub = sub or PushSubscription(user_id=user.id, endpoint=body.endpoint, p256dh="", auth="")
    sub.user_id, sub.p256dh, sub.auth = user.id, body.keys.get("p256dh", ""), body.keys.get("auth", "")
    session.add(sub)
    session.commit()
    return {"ok": True}


@router.post("/push/test")
def push_test(user: User = Depends(current_user), session: Session = Depends(get_session)):
    from ..services.push import notify

    el = user.lang == "el"
    notify(session, user.id, "HyperMarket", "Οι ειδοποιήσεις λειτουργούν 🎉" if el else "Notifications work 🎉", url="/watchlist")
    return {"ok": True}
