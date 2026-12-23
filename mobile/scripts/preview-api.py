"""The API on a throwaway copy of the database, for the app's web preview. Run it with backend/.venv's Python."""
import os
import sqlite3
import sys
import tempfile
from pathlib import Path

backend = Path(__file__).resolve().parents[2] / "backend"
source = backend / "data" / "hypermarket.db"

with tempfile.TemporaryDirectory(prefix="hypermarket-preview-", ignore_cleanup_errors=True) as tmp:
    if source.exists():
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
        "ADMIN_EMAIL": "preview@hypermarket.local",  # test account, exists only in this copy
        "PUBLIC_URL": "http://localhost:8081",
        "CORS_ORIGINS": "http://localhost:8081",
    })
    sys.path.insert(0, str(backend))
    import uvicorn

    uvicorn.run("app.main:app", host="127.0.0.1", port=8000)
