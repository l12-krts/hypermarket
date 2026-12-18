"""Getting HTML: plain HTTP for server-rendered shops, undetected-chromedriver for JS apps.

Scrapers are synchronous and run in worker threads. There is only ever one Chrome at a time
(a Raspberry Pi has little RAM), guarded by a lock and reused across pages, then shut down when idle.
"""
from __future__ import annotations

import logging
import shutil
import threading
import time

import httpx

from ..config import get_settings

log = logging.getLogger("hypermarket.fetch")

UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)


class Blocked(RuntimeError):
    """The site answered with a bot wall / captcha / 403. We don't try to get around those."""


_http: httpx.Client | None = None
_http_lock = threading.Lock()


def http() -> httpx.Client:
    global _http
    with _http_lock:
        if _http is None:
            _http = httpx.Client(
                headers={"User-Agent": UA, "Accept-Language": "el-GR,el;q=0.9,en;q=0.6"},
                follow_redirects=True,
                timeout=30,
            )
        return _http


_last_hit: dict[str, float] = {}
_throttle_lock = threading.Lock()
MIN_GAP = 1.5  # seconds between two requests to the same site


def _throttle(url: str) -> None:
    host = httpx.URL(url).host
    with _throttle_lock:
        wait = _last_hit.get(host, 0) + MIN_GAP - time.time()
        _last_hit[host] = max(time.time(), _last_hit.get(host, 0) + MIN_GAP)
    if wait > 0:
        time.sleep(wait)


def get_html(url: str, params: dict | None = None) -> str:
    _throttle(url)
    r = http().get(url, params=params)
    if r.status_code in (403, 429):
        raise Blocked(f"{url} → HTTP {r.status_code}")
    r.raise_for_status()
    _check_wall(url, r.text)
    return r.text


def _check_wall(url: str, html: str) -> None:
    head = html[:4000].lower()
    if "too many requests" in head and len(html) < 5000:
        raise Blocked(f"{url} → rate limited (429)")
    if "<title>bot verification" in head or "recaptcha" in head and len(html) < 8000 or "403 forbidden" in head and len(html) < 2000:
        raise Blocked(f"{url} → bot verification page")


# ── Browser ──────────────────────────────────────────────────────────────


class Browser:
    IDLE_SECONDS = 90

    def __init__(self) -> None:
        self._driver = None
        self._lock = threading.RLock()
        self._last_used = 0.0
        self._reaper: threading.Thread | None = None

    def _start(self):
        import undetected_chromedriver as uc

        uc.Chrome.__del__ = lambda self: None  # we quit() explicitly; its __del__ only logs noise on Windows

        s = get_settings()
        opts = uc.ChromeOptions()
        for arg in ("--lang=el-GR", "--window-size=1366,900", "--no-first-run", "--disable-dev-shm-usage",
                    "--blink-settings=imagesEnabled=false", "--mute-audio"):
            opts.add_argument(arg)
        if s.browser_no_sandbox:
            opts.add_argument("--no-sandbox")
        kwargs: dict = {"options": opts, "headless": s.browser_headless, "use_subprocess": True}
        chrome = s.chrome_path or shutil.which("chromium") or shutil.which("chromium-browser")
        if chrome:
            kwargs["browser_executable_path"] = chrome
        if s.chromedriver_path:
            kwargs["driver_executable_path"] = s.chromedriver_path
        if s.chrome_version_main:
            kwargs["version_main"] = s.chrome_version_main
        log.info("starting browser (%s)", chrome or "system chrome")
        driver = uc.Chrome(**kwargs)
        driver.set_page_load_timeout(60)
        return driver

    def render(self, url: str, wait: float | None = None, scroll: bool = True, wait_for: str | None = None) -> str:
        """Open url, let the JS app render, return the final HTML."""
        s = get_settings()
        _throttle(url)
        with self._lock:
            if self._driver is None:
                self._driver = self._start()
                self._ensure_reaper()
            d = self._driver
            try:
                d.get(url)
            except Exception as e:  # a hung page: restart chrome once
                log.warning("browser get failed (%s), restarting", e)
                self.close()
                self._driver = d = self._start()
                d.get(url)
            deadline = time.time() + (wait if wait is not None else s.browser_page_wait)
            if wait_for:
                while time.time() < deadline:
                    if d.execute_script("return !!document.querySelector(arguments[0])", wait_for):
                        time.sleep(1.0)
                        break
                    time.sleep(0.4)
            else:
                time.sleep(max(0.0, deadline - time.time()))
            if scroll:
                for frac in (0.35, 0.7, 1.0):
                    d.execute_script("window.scrollTo(0, document.body.scrollHeight * arguments[0])", frac)
                    time.sleep(0.6)
            html = d.page_source
            self._last_used = time.time()
        _check_wall(url, html)
        return html

    def close(self) -> None:
        with self._lock:
            if self._driver is not None:
                try:
                    self._driver.quit()
                except Exception:
                    pass
                self._driver = None

    def _ensure_reaper(self) -> None:
        if self._reaper and self._reaper.is_alive():
            return

        def reap():
            while True:
                time.sleep(15)
                with self._lock:
                    if self._driver is None:
                        return
                    if time.time() - self._last_used > self.IDLE_SECONDS:
                        log.info("closing idle browser")
                        self.close()
                        return

        self._reaper = threading.Thread(target=reap, daemon=True, name="browser-reaper")
        self._reaper.start()


browser = Browser()
