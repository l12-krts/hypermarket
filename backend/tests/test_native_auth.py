import base64
import hashlib
from datetime import timedelta
from types import SimpleNamespace

import pytest
from authlib.integrations.starlette_client import OAuthError
from fastapi.responses import RedirectResponse

from app import auth
from app import native_auth as na
from app.models import AllowedEmail, ApiToken, NativeLoginCode, utcnow

VERIFIER = "v" * 64
CHALLENGE = base64.urlsafe_b64encode(hashlib.sha256(VERIFIER.encode()).digest()).rstrip(b"=").decode()


def test_code_works_once(session, user):
    code = na.issue_code(session, user.id, CHALLENGE)
    assert na.redeem_code(session, code, VERIFIER) == user.id
    assert na.redeem_code(session, code, VERIFIER) is None


def test_wrong_verifier_fails_and_burns_the_code(session, user):
    code = na.issue_code(session, user.id, CHALLENGE)
    assert na.redeem_code(session, code, "w" * 64) is None
    assert na.redeem_code(session, code, VERIFIER) is None


def test_expired_code_fails(session, user):
    code = na.issue_code(session, user.id, CHALLENGE)
    row = session.get(NativeLoginCode, na._hash(code))
    row.expires_at = utcnow() - timedelta(seconds=1)
    session.add(row)
    session.commit()
    assert na.redeem_code(session, code, VERIFIER) is None


def test_only_hashes_are_stored(session, user):
    token = na.issue_token(session, user.id)
    assert session.get(ApiToken, token) is None
    assert session.get(ApiToken, na._hash(token)).user_id == user.id


def test_idle_token_expires_and_revoked_token_fails(session, user):
    token = na.issue_token(session, user.id)
    assert na.user_id_for_token(session, token) == user.id
    row = session.get(ApiToken, na._hash(token))
    row.last_used_at = utcnow() - timedelta(days=181)
    session.add(row)
    session.commit()
    assert na.user_id_for_token(session, token) is None
    other = na.issue_token(session, user.id)
    na.revoke_token(session, other)
    assert na.user_id_for_token(session, other) is None


def test_challenge_format():
    assert na.valid_challenge(CHALLENGE)
    assert not na.valid_challenge("short") and not na.valid_challenge("a" * 42 + "!")


# ── The full sign-in flow over HTTP ─────────────────────────────────────

LOGIN = f"/api/auth/google/login?client=native&challenge={CHALLENGE}"
CALLBACK = "/api/auth/google/callback"


@pytest.fixture
def google(monkeypatch):
    """Google itself is replaced: set .email to choose who signs in, or .error to make it fail."""
    fake = SimpleNamespace(email="admin@test.gr", error=None)

    async def redirect(request, uri):
        return RedirectResponse("https://accounts.google.com/x")

    async def token(request):
        if fake.error:
            raise fake.error
        return {"userinfo": {"email": fake.email, "email_verified": True, "name": "Test"}}

    monkeypatch.setattr(auth.oauth.google, "authorize_redirect", redirect)
    monkeypatch.setattr(auth.oauth.google, "authorize_access_token", token)
    return fake


def location(client, path):
    return client.get(path, follow_redirects=False).headers["location"]


def native_token(client):
    client.get(LOGIN, follow_redirects=False)
    url = location(client, CALLBACK)
    assert url.startswith("hypermarket://auth?code=")
    res = client.post("/api/auth/native/token", json={"code": url.split("code=")[1], "verifier": VERIFIER})
    assert res.status_code == 200
    return res.json()["token"]


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def test_native_flow(client, google):
    res = client.get("/api/auth/me", headers=bearer(native_token(client)))
    assert res.status_code == 200 and res.json()["email"] == "admin@test.gr"


def test_native_flow_leaves_no_web_session(client, google):
    native_token(client)
    assert client.get("/api/auth/me").status_code == 401


def test_code_exchange_rejects_a_used_code(client, google):
    client.get(LOGIN, follow_redirects=False)
    body = {"code": location(client, CALLBACK).split("code=")[1], "verifier": VERIFIER}
    assert client.post("/api/auth/native/token", json=body).status_code == 200
    res = client.post("/api/auth/native/token", json=body)
    assert res.status_code == 400 and res.json()["detail"] == "invalid or expired code"


def test_native_not_allowed(client, google):
    google.email = "stranger@test.gr"
    client.get(LOGIN, follow_redirects=False)
    assert location(client, CALLBACK) == "hypermarket://auth?error=not_allowed"


def test_native_oauth_error(client, google):
    google.error = OAuthError("denied")
    client.get(LOGIN, follow_redirects=False)
    assert location(client, CALLBACK) == "hypermarket://auth?error=oauth"


def test_bad_challenge(client, google):
    assert client.get("/api/auth/google/login?client=native&challenge=x", follow_redirects=False).status_code == 400
    assert client.get("/api/auth/google/login?client=native", follow_redirects=False).status_code == 400


def test_abandoned_native_login_does_not_leak(client, google):
    client.get(LOGIN, follow_redirects=False)
    client.get("/api/auth/google/login", follow_redirects=False)
    assert location(client, CALLBACK) == "http://testserver/"


def test_web_flow_unchanged(client, google):
    client.get("/api/auth/google/login", follow_redirects=False)
    assert location(client, CALLBACK) == "http://testserver/"
    assert client.get("/api/auth/me").status_code == 200


def test_removed_user(client, session, google):
    session.add(AllowedEmail(email="friend@test.gr"))
    session.commit()
    google.email = "friend@test.gr"
    token = native_token(client)
    session.delete(session.get(AllowedEmail, "friend@test.gr"))
    session.commit()
    res = client.get("/api/auth/me", headers=bearer(token))
    assert res.status_code == 403 and res.json()["detail"] == "not allowed"
    assert session.get(ApiToken, na._hash(token)) is None


def test_bad_bearer_is_401_even_with_cookie(client, google):
    client.get("/api/auth/google/login", follow_redirects=False)
    client.get(CALLBACK, follow_redirects=False)
    res = client.get("/api/auth/me", headers=bearer("nope"))
    assert res.status_code == 401 and res.json()["detail"] == "not signed in"


def test_logout_revokes_token(client, google):
    token = native_token(client)
    assert client.post("/api/auth/logout", headers=bearer(token)).status_code == 200
    assert client.get("/api/auth/me", headers=bearer(token)).status_code == 401
