from __future__ import annotations

from dataclasses import dataclass, field

from .deals import DealInfo, classify


@dataclass
class Item:
    """One product as a source shows it."""

    chain: str
    name: str
    price: float
    ext_id: str
    url: str | None = None
    image: str | None = None
    old_price: float | None = None
    unit_price: float | None = None
    unit: str | None = None
    brand: str | None = None
    ean: str | None = None
    category: str | None = None
    badges: list[str] = field(default_factory=list)
    on_offer: bool = False
    group_key: str | None = None  # aggregators: id that groups the same product across chains
    deal: DealInfo | None = None

    def finalize(self) -> "Item":
        self.name = " ".join(self.name.split())
        if self.old_price is not None and self.old_price <= self.price + 0.004:
            self.old_price = None
        if self.deal is None:
            self.deal = classify(self.badges, self.price, self.old_price)
        if self.deal is not None or self.old_price:
            self.on_offer = True
        return self


@dataclass
class FlyerInfo:
    chain: str
    title: str
    url: str
    embed_url: str | None = None
    cover: str | None = None
    pdf_url: str | None = None
    pages: list[str] = field(default_factory=list)


class Scraper:
    """A source. Chain scrapers report their own chain; aggregators report many chains."""

    key: str = ""
    name: str = ""
    kind: str = "chain"  # chain | aggregator | gov
    homepage: str = ""
    needs_browser: bool = False
    enabled: bool = True
    disabled_reason: str | None = None

    def search(self, query: str, limit: int = 40) -> list[Item]:
        return []

    def offers(self, max_pages: int = 3) -> list[Item]:
        return []

    def flyers(self) -> list[FlyerInfo]:
        return []
