"""API test setup. Settings are fixed before anything from app is imported, so tests never touch the real database."""
from __future__ import annotations

import os
import tempfile
from pathlib import Path

_tmp = Path(tempfile.mkdtemp(prefix="hypermarket-tests-"))
os.environ.update({
    "DATABASE_URL": f"sqlite:///{(_tmp / 'test.db').as_posix()}",
    "DATA_DIR": str(_tmp),
    "SCHEDULER_ENABLED": "false",
    "ADMIN_EMAIL": "admin@test.gr",
    "PUBLIC_URL": "http://testserver",
    "SESSION_SECRET": "test",
    "GOOGLE_CLIENT_ID": "x",
    "GOOGLE_CLIENT_SECRET": "y",
    "DEV_LOGIN": "true",
})

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlmodel import Session, SQLModel  # noqa: E402

from app.db import engine, init_db  # noqa: E402
from app.models import User  # noqa: E402


@pytest.fixture
def session():
    assert "hypermarket.db" not in str(engine.url), "tests must never use the real database"
    init_db()
    SQLModel.metadata.drop_all(engine)
    SQLModel.metadata.create_all(engine)
    with Session(engine) as s:
        yield s


@pytest.fixture
def client(session):
    from app.main import app

    return TestClient(app)  # not used as a context manager: startup jobs must not run


@pytest.fixture
def user(session) -> User:
    u = User(email="admin@test.gr", name="Admin")
    session.add(u)
    session.commit()
    session.refresh(u)
    return u
