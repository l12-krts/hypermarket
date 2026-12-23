"""Database tables.

A *Product* is the canonical thing a shopper buys ("ΔΕΛΤΑ Γάλα 1.5% 1lt"). Each chain that sells it
has a *Listing* with the current price, and every daily scrape appends a *PricePoint* for history.
"""
from __future__ import annotations

from datetime import date, datetime, timezone

from sqlalchemy import Column, UniqueConstraint
from sqlalchemy.types import JSON
from sqlmodel import Field, SQLModel


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime | None) -> str | None:
    """UTC ISO-8601 with a Z, for the API."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


# ── Catalog ─────────────────────────────────────────────────────────────


class Product(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    name: str
    match_key: str = Field(index=True, unique=True)  # normalized name / ean key used to merge listings
    search_text: str = Field(index=True)  # accent-free lowercase text used by search
    brand: str | None = None
    size: str | None = None
    ean: str | None = Field(default=None, index=True)
    image: str | None = None
    category: str | None = None
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)


class Listing(SQLModel, table=True):
    __table_args__ = (UniqueConstraint("chain", "source", "ext_id"),)

    id: int | None = Field(default=None, primary_key=True)
    product_id: int = Field(foreign_key="product.id", index=True)
    chain: str = Field(index=True)  # which supermarket sells it (ab, sklavenitis, ...)
    source: str  # which scraper saw it (the chain itself, or an aggregator)
    ext_id: str  # id on the source site (sku / url slug)
    name: str
    url: str | None = None
    image: str | None = None
    price: float
    old_price: float | None = None
    unit_price: float | None = None
    unit: str | None = None  # "kg", "lt", "τεμ"
    on_offer: bool = False
    deal_type: str | None = None  # percent | price_cut | multibuy | points | spend_get | other
    deal_text: str | None = None
    points_value: float | None = None  # € of loyalty points a deal gives back, when known
    points: int | None = None  # loyalty points a deal gives, when the store states points
    seen_at: datetime = Field(default_factory=utcnow, index=True)


class PricePoint(SQLModel, table=True):
    __table_args__ = (UniqueConstraint("listing_id", "day"),)

    id: int | None = Field(default=None, primary_key=True)
    listing_id: int = Field(foreign_key="listing.id", index=True)
    day: date = Field(index=True)
    price: float
    old_price: float | None = None
    deal_text: str | None = None


class Flyer(SQLModel, table=True):
    __table_args__ = (UniqueConstraint("chain", "url"),)

    id: int | None = Field(default=None, primary_key=True)
    chain: str = Field(index=True)
    title: str
    url: str  # page to open
    embed_url: str | None = None  # iframe-able viewer (Publitas etc.)
    cover: str | None = None
    pdf_url: str | None = None
    pages: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    first_seen: datetime = Field(default_factory=utcnow, index=True)
    last_seen: datetime = Field(default_factory=utcnow)


class Deal(SQLModel, table=True):
    """A loyalty/bonus-points or multibuy deal, e.g. 'spend 12€ on toilet paper, get 4€ in points'."""

    __table_args__ = (UniqueConstraint("chain", "signature"),)

    id: int | None = Field(default=None, primary_key=True)
    chain: str = Field(index=True)
    signature: str  # stable hash of the deal text + product
    deal_type: str
    title: str
    text: str
    product_id: int | None = Field(default=None, foreign_key="product.id")
    url: str | None = None
    image: str | None = None
    points_value: float | None = None
    points: int | None = None
    spend_threshold: float | None = None
    price: float | None = None
    old_price: float | None = None
    first_seen: datetime = Field(default_factory=utcnow, index=True)
    last_seen: datetime = Field(default_factory=utcnow, index=True)


class SearchLog(SQLModel, table=True):
    """When a query was last searched live, so repeated searches are served from cache."""

    query: str = Field(primary_key=True)
    searched_at: datetime = Field(default_factory=utcnow)
    status: str = "done"  # running | done


class ScrapeRun(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    source: str = Field(index=True)
    task: str  # offers | flyers | search | watchlist
    started_at: datetime = Field(default_factory=utcnow, index=True)
    finished_at: datetime | None = None
    ok: bool = False
    items: int = 0
    error: str | None = None


# ── People ──────────────────────────────────────────────────────────────


class User(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    email: str = Field(index=True, unique=True)
    name: str | None = None
    picture: str | None = None
    lang: str = "el"
    created_at: datetime = Field(default_factory=utcnow)
    last_seen: datetime = Field(default_factory=utcnow)


class AllowedEmail(SQLModel, table=True):
    email: str = Field(primary_key=True)
    note: str | None = None
    added_at: datetime = Field(default_factory=utcnow)


class ApiToken(SQLModel, table=True):
    """A signed-in phone. Only the token's hash is stored."""

    token_hash: str = Field(primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    created_at: datetime = Field(default_factory=utcnow)
    last_used_at: datetime = Field(default_factory=utcnow)


class NativeLoginCode(SQLModel, table=True):
    """One-time code that hands a finished Google sign-in from the browser to the native app."""

    code_hash: str = Field(primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    challenge: str
    expires_at: datetime


class WatchItem(SQLModel, table=True):
    __table_args__ = (UniqueConstraint("user_id", "product_id"),)

    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    product_id: int = Field(foreign_key="product.id")
    target_price: float | None = None
    notify_sale: bool = True
    notify_points: bool = True
    last_alert_signature: str | None = None  # don't re-notify the same deal every day
    created_at: datetime = Field(default_factory=utcnow)


class LoyaltyCard(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    chain: str  # chain key, or "other"
    number: str
    format: str = "code128"  # bwip-js symbology id: ean13, code128, qrcode, ...
    label: str | None = None  # e.g. the holder name
    position: int = 0
    created_at: datetime = Field(default_factory=utcnow)


class CardPrefix(SQLModel, table=True):
    """Barcode prefixes that identify a chain's loyalty card. Learned from saved cards, editable by the admin."""

    prefix: str = Field(primary_key=True)
    chain: str
    learned: bool = True


class ShoppingList(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    name: str = "Λίστα"
    created_at: datetime = Field(default_factory=utcnow)


class ListItem(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    list_id: int = Field(foreign_key="shoppinglist.id", index=True)
    product_id: int | None = Field(default=None, foreign_key="product.id")
    text: str
    qty: float = 1
    checked: bool = False
    position: int = 0


class PushSubscription(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    endpoint: str = Field(unique=True)
    p256dh: str
    auth: str
    created_at: datetime = Field(default_factory=utcnow)


class Notification(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    title: str
    body: str
    url: str | None = None
    product_id: int | None = None
    read: bool = False
    created_at: datetime = Field(default_factory=utcnow, index=True)
