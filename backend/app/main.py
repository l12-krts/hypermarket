"""HyperMarket API. Run: uvicorn app.main:app --reload (from backend/)."""
from __future__ import annotations

import logging
import threading
import time
from contextlib import asynccontextmanager
from datetime import timedelta

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from starlette.middleware.sessions import SessionMiddleware

from . import auth
from .config import get_settings
from .db import init_db
from .models import utcnow
from .routers import admin, catalog, me
from .services import runner

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("hypermarket")
settings = get_settings()
scheduler = BackgroundScheduler(timezone=settings.timezone)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    if settings.session_secret.startswith("change-me") and settings.public_url.startswith("https://"):
        log.warning("SESSION_SECRET is the default value — set a long random one before sharing the app")
    if not settings.admin_email:
        log.warning("ADMIN_EMAIL is not set — nobody can sign in or manage the access list")
    if settings.scheduler_enabled:
        h, m = settings.scrape_hour_minute
        scheduler.add_job(runner.run_daily, CronTrigger(hour=h, minute=m, timezone=settings.timezone),
                          id="daily-scrape", replace_existing=True, misfire_grace_time=3 * 3600, coalesce=True)
        scheduler.start()
        log.info("daily scrape scheduled at %s (%s)", settings.scrape_time, settings.timezone)
        last = runner.last_daily_finished()
        if settings.scrape_on_startup_if_stale and (last is None or utcnow() - last > timedelta(hours=26)):
            def later():
                time.sleep(20)
                runner.run_daily()
            threading.Thread(target=later, daemon=True, name="startup-scrape").start()
            log.info("cache is stale (last scrape: %s) → scraping shortly", last)
    yield
    if scheduler.running:
        scheduler.shutdown(wait=False)


app = FastAPI(title="HyperMarket", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    SessionMiddleware, secret_key=settings.session_secret, session_cookie="hm_session", max_age=60 * 60 * 24 * 90,
    same_site="lax", https_only=settings.public_url.startswith("https://"),
)
app.add_middleware(
    CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(catalog.router)
app.include_router(me.router)
app.include_router(admin.router)


@app.get("/api/health")
def health():
    return {"ok": True}


# ── Built frontend (production / Docker) ─────────────────────────────────
dist = settings.frontend_dist


@app.get("/{path:path}", include_in_schema=False)
def spa(path: str):
    if path.startswith("api/"):
        return JSONResponse({"detail": "not found"}, status_code=404)
    if not dist.exists():
        return JSONResponse({"detail": "frontend not built: run `npm run build` in frontend/ (or use the Vite dev server)"}, 404)
    target = (dist / path).resolve()
    if path and target.is_file() and dist.resolve() in target.parents:
        headers = {"Cache-Control": "no-cache"} if path in ("sw.js", "manifest.webmanifest", "index.html") else (
            {"Cache-Control": "public, max-age=31536000, immutable"} if path.startswith("assets/") else None)
        return FileResponse(target, headers=headers)
    return FileResponse(dist / "index.html", headers={"Cache-Control": "no-cache"})
