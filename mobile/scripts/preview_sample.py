"""Made-up products and prices for the web preview, the same ones as in the approved prototype."""
from __future__ import annotations

from datetime import date, timedelta

ART = "http://localhost:8000/preview-art"
DAY = timedelta(days=1)

# name, size, picture, {chain: (price, old price)}
PRODUCTS = [
    ("Γάλα φρέσκο 3,5%", "1 lt", "milk", {"ab": (1.72, None), "sklavenitis": (1.65, None), "masoutis": (1.29, 1.79), "mymarket": (1.69, None), "galaxias": (1.74, None)}),
    ("Καφές φίλτρου", "500 g", "coffee", {"ab": (5.49, 7.85), "sklavenitis": (6.95, None), "masoutis": (7.10, None), "mymarket": (6.49, None), "galaxias": (7.25, None)}),
    ("Ελαιόλαδο εξαιρετικό παρθένο", "1 lt", "oil", {"ab": (9.95, None), "sklavenitis": (8.90, 11.50), "masoutis": (9.80, None), "mymarket": (9.65, None), "galaxias": (10.20, None)}),
    ("Φέτα ΠΟΠ", "400 g", "feta", {"ab": (5.35, None), "sklavenitis": (5.10, None), "masoutis": (5.25, None), "mymarket": (4.20, 5.60), "galaxias": (5.45, None)}),
    ("Σπαγγέτι Νο 6", "500 g", "pasta", {"ab": (1.05, None), "sklavenitis": (0.98, None), "masoutis": (1.02, None), "mymarket": (1.09, None), "galaxias": (0.79, 1.15)}),
    ("Υγρό πλυντηρίου ρούχων με άρωμα λεβάντα", "40 πλύσεις", "wash", {"ab": (9.90, None), "sklavenitis": (8.49, 14.15), "masoutis": (10.90, None), "mymarket": (9.95, None)}),
    ("Χαρτί υγείας", "12 ρολά", "paper", {"ab": (6.20, None), "sklavenitis": (6.45, None), "masoutis": (5.15, 7.35), "mymarket": (6.30, None), "galaxias": (6.60, None)}),
    ("Αυγά ελευθέρας βοσκής", "6 τεμ.", "eggs", {"ab": (2.45, None), "sklavenitis": (2.30, None), "masoutis": (2.39, None), "mymarket": (1.95, 2.60), "galaxias": (2.55, None)}),
    ("Γιαούρτι στραγγιστό", "3 × 200 g", "yog", {"ab": (2.69, 3.59), "sklavenitis": (3.15, None), "masoutis": (3.20, None), "galaxias": (3.35, None)}),
    ("Χυμός πορτοκάλι", "1 lt", "juice", {"ab": (2.10, None), "sklavenitis": (1.98, None), "masoutis": (2.05, None), "mymarket": (2.15, None), "galaxias": (1.58, 2.25)}),
]
# weeks ago, chain, product, spend, points
BONUS = [
    (0, "ab", 2, 12, 200), (0, "ab", 9, None, 80), (0, "galaxias", 10, None, 120), (0, "galaxias", 5, 5, 60), (0, "masoutis", 7, 15, 300),
    (1, "masoutis", 1, None, 50), (1, "ab", 6, 10, 150), (1, "galaxias", 4, None, 90), (2, "ab", 3, 20, 400), (2, "masoutis", 8, None, 40),
]
FLYERS = [("sklavenitis", "Χαμηλές τιμές"), ("masoutis", "Η εβδομάδα μας"), ("mymarket", "Προσφορές"), ("ab", "Τιμές ΑΒίαστες")]
CARDS = [("ab", "5201266048219"), ("masoutis", "2904177355018"), ("galaxias", "2800911627435"), ("synka", "9773004182601"), ("xalkiadakis", "2500884173965"), ("thanopoulos", "2607319055148")]


def fill(session, email: str) -> None:
    from app import models as m
    from app.scrapers.text import search_text

    now, today = m.utcnow(), date.today()
    user = m.User(email=email, name="Δοκιμή")
    session.add(user)
    for i, (name, size, art, prices) in enumerate(PRODUCTS, 1):
        session.add(m.Product(id=i, name=name, size=size, match_key=f"sample-{i}", search_text=search_text(f"{name} {art}"), ean=f"52010041233{i:02}", image=f"{ART}/{art}.png"))
        session.flush()
        for chain, (price, old) in prices.items():
            listing = m.Listing(product_id=i, chain=chain, source=chain, ext_id=str(i), name=name, url="https://example.com/", price=price, old_price=old,
                                on_offer=old is not None, deal_type="percent" if old else None, seen_at=now - timedelta(hours=3))
            session.add(listing)
            session.flush()
            usual = old or price
            for days, k in ((56, 1.03), (44, 1), (32, 1.05), (24, 1.02), (16, 0.97), (8, 1)):
                session.add(m.PricePoint(listing_id=listing.id, day=today - days * DAY, price=round(usual * k, 2)))
            session.add(m.PricePoint(listing_id=listing.id, day=today, price=price, old_price=old))
    for i, (weeks, chain, pid, spend, points) in enumerate(BONUS):
        name, _, art, _ = PRODUCTS[pid - 1]
        seen = now - timedelta(weeks=weeks)
        session.add(m.Deal(chain=chain, signature=str(i), deal_type="spend_get" if spend else "points", title=name, text="Πόντοι bonus", product_id=pid,
                           image=f"{ART}/{art}.png", points=points, spend_threshold=spend, first_seen=seen - 2 * DAY, last_seen=seen))
    for chain, title in FLYERS:
        pages = [f"{ART}/flyer-{chain}-{n}.png" for n in (1, 2, 3)]
        session.add(m.Flyer(chain=chain, title=title, url=f"https://example.com/{chain}", cover=pages[0], pages=pages))
    session.add(m.ScrapeRun(source="ab", task="offers", ok=True, finished_at=now - timedelta(hours=2)))
    session.flush()

    for i, (chain, number) in enumerate(CARDS):
        session.add(m.LoyaltyCard(user_id=user.id, chain=chain, number=number, format="code128", position=i))
    shopping = m.ShoppingList(user_id=user.id)
    session.add(shopping)
    session.flush()
    for pid, qty, checked in ((1, 2, False), (4, 1, False), (2, 1, False), (7, 1, False), (8, 1, True)):
        session.add(m.ListItem(list_id=shopping.id, product_id=pid, text=PRODUCTS[pid - 1][0], qty=qty, checked=checked))
    for pid, target in ((2, 6.0), (3, None), (9, None)):
        session.add(m.WatchItem(user_id=user.id, product_id=pid, target_price=target))
    for hours, pid, chain, read in ((2, 2, "ΑΒ Βασιλόπουλος", False), (2, 3, "Σκλαβενίτης", False), (26, 7, "Μασούτης", True), (72, 4, "My Market", True)):
        name = PRODUCTS[pid - 1][0]
        session.add(m.Notification(user_id=user.id, title=name, body=f"Σε προσφορά: {chain}", url=f"/product/{pid}", product_id=pid, read=read, created_at=now - timedelta(hours=hours)))
    session.commit()
