"""Runtime settings, read from environment variables or backend/.env."""
from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BACKEND_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(ROOT_DIR / ".env", BACKEND_DIR / ".env"), extra="ignore")

    # ── Scraping schedule ──────────────────────────────────────────────
    # Daily scrape time, 24h "HH:MM" in TIMEZONE. Change it here or with SCRAPE_TIME=05:30.
    scrape_time: str = "06:00"
    timezone: str = "Europe/Athens"
    scrape_on_startup_if_stale: bool = True  # run a scrape at boot if the cache is older than a day
    scheduler_enabled: bool = True

    # ── Browser (undetected-chromedriver) ──────────────────────────────
    # On the Raspberry Pi image these point at Debian's chromium + chromium-driver.
    chrome_path: str | None = None
    chromedriver_path: str | None = None
    chrome_version_main: int | None = None
    browser_headless: bool = True
    browser_no_sandbox: bool = False  # required when Chromium runs as root inside Docker
    browser_page_wait: float = 8.0  # seconds to let SPA pages render

    # ── Storage ────────────────────────────────────────────────────────
    data_dir: Path = BACKEND_DIR / "data"
    database_url: str | None = None  # defaults to sqlite in data_dir

    # ── Auth ───────────────────────────────────────────────────────────
    session_secret: str = "change-me-in-production"
    admin_email: str | None = None
    google_client_id: str | None = None
    google_client_secret: str | None = None
    public_url: str = "http://localhost:5173"  # where the frontend is served (OAuth redirect target)
    # Dev login: lets you sign in as any allowed email without Google, only from localhost.
    dev_login: bool = True

    # ── Web push (VAPID) ───────────────────────────────────────────────
    vapid_public_key: str | None = None
    vapid_private_key: str | None = None
    vapid_subject: str = "mailto:admin@example.com"

    # ── Serving ────────────────────────────────────────────────────────
    frontend_dist: Path = ROOT_DIR / "frontend" / "dist"
    cors_origins: str = "http://localhost:5173,http://localhost:8081"  # Vite and the Expo web preview

    @property
    def db_url(self) -> str:
        if self.database_url:
            return self.database_url
        self.data_dir.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{(self.data_dir / 'hypermarket.db').as_posix()}"

    @property
    def scrape_hour_minute(self) -> tuple[int, int]:
        h, m = self.scrape_time.strip().split(":")
        return int(h), int(m)

    @property
    def google_enabled(self) -> bool:
        return bool(self.google_client_id and self.google_client_secret)


@lru_cache
def get_settings() -> Settings:
    return Settings()
