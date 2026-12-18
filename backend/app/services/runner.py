"""Running scrapers: the daily job, live searches, and the scraper health log."""
from __future__ import annotations

import logging
import threading
import traceback
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta

from sqlmodel import Session, col, select

from ..db import engine
from ..models import Flyer, Product, ScrapeRun, SearchLog, WatchItem, iso, utcnow
from ..scrapers.base import Scraper
from ..scrapers.fetch import Blocked, browser
from ..scrapers.registry import FAST_SEARCH, SCRAPERS, SLOW_SEARCH
from ..scrapers.text import search_text
from .alerts import check_watchlist
from .catalog import ingest

log = logging.getLogger("hypermarket.runner")

_daily_lock = threading.Lock()
_pool = ThreadPoolExecutor(max_workers=3, thread_name_prefix="search")
state = {"daily_running": False, "daily_started": None, "daily_progress": "", "last_daily": None}

SEARCH_TTL = timedelta(hours=20)


def _run(source: str, task: str, fn) -> int:
    with Session(engine) as s:
        run = ScrapeRun(source=source, task=task)
        s.add(run)
        s.commit()
        s.refresh(run)
        try:
            n = fn(s)
            run.ok, run.items = True, n
        except Blocked as e:
            run.error = f"blocked: {e}"
            log.warning("%s/%s blocked: %s", source, task, e)
            n = 0
        except Exception as e:  # noqa: BLE001
            run.error = f"{type(e).__name__}: {e}"[:500]
            log.error("%s/%s failed\n%s", source, task, traceback.format_exc())
            n = 0
        run.finished_at = utcnow()
        s.add(run)
        s.commit()
        return n


def scrape_offers(key: str) -> int:
    sc = SCRAPERS[key]
    return _run(key, "offers", lambda s: ingest(s, sc.offers(), key))


def scrape_flyers(key: str) -> int:
    sc = SCRAPERS[key]

    def go(s: Session) -> int:
        found = sc.flyers()
        now = utcnow()
        for f in found:
            row = s.exec(select(Flyer).where(Flyer.chain == f.chain, Flyer.url == f.url)).first()
            if row is None:
                row = Flyer(chain=f.chain, title=f.title, url=f.url)
            row.title, row.embed_url, row.pdf_url, row.last_seen = f.title, f.embed_url, f.pdf_url, now
            row.cover = f.cover or row.cover
            row.pages = f.pages or row.pages
            s.add(row)
        s.commit()
        return len(found)

    return _run(key, "flyers", go)


def search_source(key: str, query: str) -> int:
    sc = SCRAPERS[key]
    return _run(key, "search", lambda s: ingest(s, sc.search(query), key))


def run_daily() -> None:
    """Offers + flyers from every source, then refresh watched products, then send alerts."""
    if not _daily_lock.acquire(blocking=False):
        log.info("daily scrape already running")
        return
    state.update(daily_running=True, daily_started=iso(utcnow()))
    try:
        sources = [k for k, sc in SCRAPERS.items() if sc.enabled]
        # plain-HTTP sources first (fast), then the ones that need Chrome
        sources.sort(key=lambda k: SCRAPERS[k].needs_browser)
        for k in sources:
            state["daily_progress"] = f"offers: {k}"
            scrape_offers(k)
            if type(SCRAPERS[k]).flyers is not Scraper.flyers:
                state["daily_progress"] = f"flyers: {k}"
                scrape_flyers(k)
        state["daily_progress"] = "watchlist"
        refresh_watchlist()
        state["daily_progress"] = "alerts"
        with Session(engine) as s:
            check_watchlist(s)
        state["last_daily"] = iso(utcnow())
    finally:
        browser.close()
        state.update(daily_running=False, daily_progress="")
        _daily_lock.release()


def refresh_watchlist() -> None:
    """Re-search every watched product by name on the fast sources so its prices are today's."""
    with Session(engine) as s:
        ids = sorted({w.product_id for w in s.exec(select(WatchItem)).all()})
        names = [p.name for p in s.exec(select(Product).where(col(Product.id).in_(ids))).all()] if ids else []
    for name in names:
        for key in FAST_SEARCH[:2]:  # the comparison sites cover every chain in one request
            search_source(key, name)


def last_daily_finished() -> datetime | None:
    with Session(engine) as s:
        run = s.exec(select(ScrapeRun).where(ScrapeRun.task == "offers", ScrapeRun.ok == True)  # noqa: E712
                     .order_by(col(ScrapeRun.finished_at).desc())).first()
        return run.finished_at if run else None


# ── Live search ──────────────────────────────────────────────────────────


def search_status(query: str) -> str:
    q = search_text(query)
    with Session(engine) as s:
        row = s.get(SearchLog, q)
        if row is None:
            return "none"
        if row.status == "running" and utcnow() - row.searched_at > timedelta(minutes=5):
            return "done"
        if row.status == "done" and utcnow() - row.searched_at > SEARCH_TTL:
            return "stale"
        return row.status


def start_live_search(query: str, deep: bool = True) -> str:
    """Kick off a background search unless a fresh one exists. Returns the status."""
    q = search_text(query)
    if len(q) < 2:
        return "done"
    status = search_status(query)
    if status in ("running", "done"):
        return status
    with Session(engine) as s:
        row = s.get(SearchLog, q) or SearchLog(query=q)
        row.searched_at, row.status = utcnow(), "running"
        s.add(row)
        s.commit()

    def job():
        try:
            futures = [_pool.submit(search_source, k, query) for k in FAST_SEARCH if SCRAPERS[k].enabled]
            for f in futures:
                f.result()
            if deep:
                for k in SLOW_SEARCH:
                    if SCRAPERS[k].enabled:
                        search_source(k, query)
        finally:
            with Session(engine) as s:
                row = s.get(SearchLog, q)
                if row:
                    row.status = "done"
                    s.add(row)
                    s.commit()

    threading.Thread(target=job, daemon=True, name=f"live-search:{q}").start()
    return "running"


def source_health() -> list[dict]:
    out = []
    with Session(engine) as s:
        for key, sc in SCRAPERS.items():
            runs = s.exec(select(ScrapeRun).where(ScrapeRun.source == key).order_by(col(ScrapeRun.started_at).desc()).limit(8)).all()
            last = runs[0] if runs else None
            last_ok = next((r for r in runs if r.ok), None)
            out.append({
                "key": key, "name": sc.name, "kind": sc.kind, "homepage": sc.homepage, "enabled": sc.enabled,
                "needs_browser": sc.needs_browser, "disabled_reason": sc.disabled_reason,
                "last_run": last and {"task": last.task, "ok": last.ok, "items": last.items, "error": last.error,
                                      "at": iso(last.started_at)},
                "last_ok": last_ok and iso(last_ok.started_at),
            })
    return out
