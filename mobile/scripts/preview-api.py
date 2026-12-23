"""The API on a throwaway database, for the app's web preview. Run it with backend/.venv's Python.

With --sample it holds the prototype's made-up products instead of a copy of your data, asks no shop for prices,
and "Sign in with Google" signs in the preview account at once.
"""
import os
import sqlite3
import sys
import tempfile
from pathlib import Path

backend = Path(__file__).resolve().parents[2] / "backend"
source = backend / "data" / "hypermarket.db"
sample = "--sample" in sys.argv
EMAIL = "preview@hypermarket.local"  # test account, exists only in this copy

with tempfile.TemporaryDirectory(prefix="hypermarket-preview-", ignore_cleanup_errors=True) as tmp:
    if source.exists() and not sample:
        src = sqlite3.connect(f"{source.as_uri()}?mode=ro", uri=True)
        dst = sqlite3.connect(Path(tmp) / "hypermarket.db")
        src.backup(dst)
        src.close()
        dst.close()
    os.environ.update({
        "DATA_DIR": tmp,
        "DATABASE_URL": f"sqlite:///{(Path(tmp) / 'hypermarket.db').as_posix()}",
        "SCHEDULER_ENABLED": "false",
        "DEV_LOGIN": "true",
        "ADMIN_EMAIL": EMAIL,
        "PUBLIC_URL": "http://localhost:8081",
        "CORS_ORIGINS": "http://localhost:8081",
    })
    sys.path.insert(0, str(backend))
    import uvicorn

    from app.main import app

    if sample:
        from fastapi.responses import RedirectResponse
        from fastapi.staticfiles import StaticFiles
        from sqlmodel import Session, select
        from starlette.routing import Mount, Route

        from app.db import engine, init_db
        from app.models import User
        from app.native_auth import issue_code
        from app.services import runner

        sys.path.insert(0, str(Path(__file__).parent))
        from preview_sample import fill

        init_db()
        with Session(engine) as session:
            fill(session, EMAIL)
        runner.start_live_search = runner.search_status = lambda *a, **k: "done"

        def google_login(request):
            with Session(engine) as s:
                user = s.exec(select(User).where(User.email == EMAIL)).one()
                return RedirectResponse(f"hypermarket://auth?code={issue_code(s, user.id, request.query_params['challenge'])}")

        app.router.routes[:0] = [
            Route("/api/auth/google/login", google_login),
            Mount("/preview-art", StaticFiles(directory=Path(__file__).parent / "preview-art")),
        ]
    uvicorn.run(app, host="127.0.0.1", port=8000)
