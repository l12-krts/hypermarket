"""Render pages with the app's browser and save them as test fixtures: python scripts/capture.py URL OUT [URL OUT ...]"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.scrapers.fetch import browser  # noqa: E402

args = sys.argv[1:]
try:
    for url, out in zip(args[::2], args[1::2]):
        html = browser.render(url, wait=10)
        Path(out).write_text(html, encoding="utf-8")
        print(url, "->", out, len(html))
finally:
    browser.close()
