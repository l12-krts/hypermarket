from __future__ import annotations

from .ab import AB
from .base import Scraper
from .basketsmart import BasketSmart
from .bigle import Bigle
from .galaxias import Galaxias
from .masoutis import Masoutis
from .mymarket import MyMarket
from .others import Bazaar, Kritikos, PosoKanei
from .sklavenitis import Sklavenitis
from .synka import Synka
from .thanopoulos import Thanopoulos
from .xalkiadakis import Xalkiadakis
from .zuper import Zuper

SCRAPERS: dict[str, Scraper] = {s.key: s for s in [
    # chain e-shops
    AB(), Sklavenitis(), Masoutis(), MyMarket(), Thanopoulos(), Kritikos(), Galaxias(), Bazaar(), Xalkiadakis(), Synka(),
    # government
    PosoKanei(),
    # 3rd-party comparison sites
    BasketSmart(), Bigle(), Zuper(),
]}

# Live search order: fast plain-HTTP sources first, Chrome-rendered ones after.
FAST_SEARCH = ["basketsmart", "bigle", "sklavenitis", "mymarket", "xalkiadakis"]
SLOW_SEARCH = ["zuper", "ab", "masoutis", "thanopoulos", "galaxias"]
