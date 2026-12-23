"""Parser tests against real pages saved on 2026-12-06 (tests/fixtures). When a site changes its markup,
re-capture its fixture (plain HTML via httpx, or `python scripts/capture.py URL OUT` for Chrome-rendered
sites) and fix the parser until these pass again."""
from pathlib import Path

import pytest

from app.scrapers import ab, basketsmart, bigle, galaxias, masoutis, mymarket, sklavenitis, synka, thanopoulos, xalkiadakis, zuper
from app.scrapers.deals import classify
from app.scrapers.text import extract_size, match_key, parse_price, parse_unit_price

FX = Path(__file__).parent / "fixtures"


def load(name: str) -> str:
    if not (FX / name).exists():  # the public copy leaves the shops' saved pages out
        pytest.skip(f"{name} is not in this copy")
    return (FX / name).read_text(encoding="utf-8")


@pytest.mark.parametrize("module,fixture,minimum,chain", [
    (sklavenitis, "skl_s.html", 20, "sklavenitis"),
    (sklavenitis, "skl_offers.html", 20, "sklavenitis"),
    (mymarket, "mm_offers.html", 20, "mymarket"),
    (xalkiadakis, "xal_hot.html", 20, "xalkiadakis"),
    (synka, "synka_offers.html", 10, "synka"),
    (masoutis, "mas_offers.html", 50, "masoutis"),
    (ab, "ab_offers.html", 20, "ab"),
    (thanopoulos, "thn_offers.html", 50, "thanopoulos"),
    (galaxias, "glx_bonus.html", 10, "galaxias"),
])
def test_chain_parsers(module, fixture, minimum, chain):
    items = module.parse(load(fixture))
    assert len(items) >= minimum
    for it in items:
        assert it.chain == chain
        assert it.name and it.price > 0 and it.ext_id
    assert len({i.ext_id for i in items}) == len(items), "duplicate cards"


@pytest.mark.parametrize("module,fixture", [(basketsmart, "bs_search.html"), (bigle, "bigle_s.html"), (zuper, "r_zup.html")])
def test_aggregators_cover_several_chains(module, fixture):
    items = module.parse(load(fixture))
    assert len(items) >= 10
    assert len({i.chain for i in items}) >= 2


def test_sklavenitis_offer_has_base_price():
    it = next(i for i in sklavenitis.parse(load("skl_offers.html")) if i.old_price)
    assert it.old_price > it.price and it.deal and it.deal.type == "percent"


def test_ab_points_deal():
    deals = [i.deal for i in ab.parse(load("ab_offers.html")) if i.deal and i.deal.type == "spend_get"]
    assert deals and deals[0].spend_threshold and deals[0].points


def test_zuper_ean():
    assert any(i.ean and len(i.ean) == 13 for i in zuper.parse(load("r_zup.html")))


@pytest.mark.parametrize("text,expected", [
    ("1,25€", 1.25), ("€ 1 49", 1.49), ("2.45 €", 2.45), ("1.234,50 €", 1234.5), ("12,79€/κιλ", 12.79), ("", None),
])
def test_parse_price(text, expected):
    assert parse_price(text) == expected


def test_unit_price():
    assert parse_unit_price("2,50€/λίτρο") == (2.5, "lt")
    assert parse_unit_price("0,0022 €/τεμ") == (0.0022, "τεμ")


@pytest.mark.parametrize("badge,kind", [
    ("Με 8€-100 ΑΒ Plus πόντοι", "spend_get"),
    ("Με αγορές 12€ σε χαρτικά κερδίζεις 4€ σε πόντους", "spend_get"),
    ("Extra Bonus πόντοι", "points"),
    ("1 + 1 δώρο", "multibuy"),
    ("-25%", "percent"),
    ("Κέρδος 35%", "percent"),
    ("-0,30 €", "price_cut"),
])
def test_classify(badge, kind):
    assert classify([badge]).type == kind


def test_spend_get_values():
    d = classify(["Με αγορές 12€ σε χαρτικά κερδίζεις 4€ σε πόντους"])
    assert d.spend_threshold == 12 and d.points_value == 4


def test_match_key_merges_variants():
    assert match_key("ΔΕΛΤΑ Γάλα Φρέσκο 1.5% 1lt") == match_key("Γάλα ΔΕΛΤΑ φρέσκο 1,5% 1L")
    assert match_key("x", "5201467015247") == "ean:5201467015247"
    assert extract_size("Καφές 1000γρ") == "1kg"
