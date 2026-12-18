"""Cheapest store for a shopping list: best single chain, and the best split across two chains."""
from __future__ import annotations

from itertools import combinations

from sqlmodel import Session

from ..models import utcnow
from .catalog import FRESH_FOR, best_listings


def optimize(session: Session, lines: list[tuple[int, float]]) -> dict:
    """lines: (product_id, qty). Returns per-chain totals, the best single chain and the best pair."""
    pids = [pid for pid, _ in lines]
    listings = best_listings(session, pids)
    price: dict[int, dict[str, float]] = {}
    for pid in pids:
        fresh = [l for l in listings.get(pid, []) if utcnow() - l.seen_at <= FRESH_FOR] or listings.get(pid, [])
        price[pid] = {l.chain: l.price for l in fresh}
    chains = sorted({c for d in price.values() for c in d})
    qty = dict(lines)

    stores = []
    for c in chains:
        have = [pid for pid in pids if c in price[pid]]
        total = sum(price[pid][c] * qty[pid] for pid in have)
        stores.append({"chain": c, "total": round(total, 2), "found": len(have), "missing": [p for p in pids if p not in have]})
    stores.sort(key=lambda s: (len(s["missing"]), s["total"]))

    best_pair = None
    for a, b in combinations(chains, 2):
        total, missing, assign = 0.0, [], {}
        for pid in pids:
            opts = {c: price[pid][c] for c in (a, b) if c in price[pid]}
            if not opts:
                missing.append(pid)
                continue
            c = min(opts, key=opts.get)
            assign[pid] = c
            total += opts[c] * qty[pid]
        cand = {"chains": [a, b], "total": round(total, 2), "missing": missing, "assign": assign}
        if best_pair is None or (len(missing), total) < (len(best_pair["missing"]), best_pair["total"]):
            best_pair = cand

    cheapest_anywhere = round(sum(min(price[p].values()) * qty[p] for p in pids if price[p]), 2)
    single = stores[0] if stores else None
    return {
        "stores": stores,
        "best_single": single,
        "best_pair": best_pair if best_pair and single and best_pair["total"] < single["total"] - 0.5 else None,
        "cheapest_anywhere": cheapest_anywhere,
        "prices": {str(p): price[p] for p in pids},
    }
