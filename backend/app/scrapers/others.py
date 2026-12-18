"""Sources that can't be scraped directly, kept in the registry so the admin screen shows why."""
from __future__ import annotations

from .base import Item, Scraper
from .fetch import Blocked, get_html


class Bazaar(Scraper):
    key = "bazaar"
    name = "Bazaar"
    homepage = "https://www.bazaar-online.gr"
    enabled = False
    disabled_reason = (
        "bazaar-online.gr shows a reCAPTCHA 'Bot Verification' wall to automated browsers. HyperMarket does not "
        "bypass captchas; Bazaar prices come from BasketSmart and zuper instead."
    )


class Kritikos(Scraper):
    key = "kritikos"
    name = "Κρητικός"
    homepage = "https://kritikos-sm.gr"
    enabled = False
    disabled_reason = (
        "kritikos-sm.gr now redirects to masoutis.gr (the e-shops merged). Κρητικός store prices still come from "
        "BasketSmart, zuper and bigle."
    )


class PosoKanei(Scraper):
    """posokanei.gov.gr — the Ministry of Development's price observatory.

    It answered 403 to every automated client tested (plain HTTP and headless Chrome). The scraper keeps
    checking so the admin screen shows when it opens up; BasketSmart republishes its data meanwhile.
    """

    key = "posokanei"
    name = "posokanei.gov.gr"
    kind = "gov"
    homepage = "https://posokanei.gov.gr"

    def search(self, query: str, limit: int = 40) -> list[Item]:
        get_html(self.homepage)  # raises Blocked while the 403 persists
        return []

    def offers(self, max_pages: int = 1) -> list[Item]:
        try:
            get_html(self.homepage)
        except Blocked:
            raise
        return []
