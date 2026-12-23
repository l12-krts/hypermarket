"""Sign-in: Google OAuth, limited to an allow-list of emails. ADMIN_EMAIL is always allowed and manages the list.

Until Google Cloud credentials are set, a dev login (email only) works for requests from localhost.
"""
from __future__ import annotations

import ipaddress

from authlib.integrations.starlette_client import OAuth, OAuthError
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from sqlmodel import Session, select

from . import native_auth
from .config import get_settings
from .db import get_session
from .models import AllowedEmail, User, utcnow

router = APIRouter(prefix="/api/auth", tags=["auth"])
settings = get_settings()
NATIVE_REDIRECT = "hypermarket://auth"  # fixed on purpose: never built from the request

oauth = OAuth()
if settings.google_enabled:
    oauth.register(
        name="google",
        client_id=settings.google_client_id,
        client_secret=settings.google_client_secret,
        server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
        client_kwargs={"scope": "openid email profile", "prompt": "select_account"},
    )


def is_admin_email(email: str | None) -> bool:
    return bool(email and settings.admin_email and email.strip().lower() == settings.admin_email.strip().lower())


def is_allowed(session: Session, email: str) -> bool:
    email = email.strip().lower()
    return is_admin_email(email) or session.get(AllowedEmail, email) is not None


def user_json(u: User) -> dict:
    return {"id": u.id, "email": u.email, "name": u.name, "picture": u.picture, "lang": u.lang, "is_admin": is_admin_email(u.email)}


def _bearer(request: Request) -> str | None:
    """The native app's token. None when there is no Authorization header, "" when it isn't a bearer one."""
    header = request.headers.get("authorization")
    if header is None:
        return None
    scheme, _, token = header.partition(" ")
    return token.strip() if scheme.lower() == "bearer" else ""


def current_user(request: Request, session: Session = Depends(get_session)) -> User:
    token = _bearer(request)
    if token is None:
        uid = request.session.get("uid")
    else:
        uid = native_auth.user_id_for_token(session, token)
    user = session.get(User, uid) if uid else None
    if user is None:
        raise HTTPException(401, "not signed in")
    if not is_allowed(session, user.email):  # removed from the allow-list since signing in
        if token is None:
            request.session.clear()
        else:
            native_auth.revoke_token(session, token)
        raise HTTPException(403, "not allowed")
    return user


def admin_user(user: User = Depends(current_user)) -> User:
    if not is_admin_email(user.email):
        raise HTTPException(403, "admin only")
    return user


def _upsert_user(session: Session, email: str, name: str | None = None, picture: str | None = None) -> User:
    email = email.strip().lower()
    user = session.exec(select(User).where(User.email == email)).first()
    if user is None:
        user = User(email=email, name=name or email.split("@")[0], picture=picture)
    else:
        user.name = name or user.name
        user.picture = picture or user.picture
    user.last_seen = utcnow()
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


def _sign_in(request: Request, session: Session, email: str, name: str | None = None, picture: str | None = None) -> User:
    user = _upsert_user(session, email, name, picture)
    request.session["uid"] = user.id
    return user


def _is_local(request: Request) -> bool:
    """True only when the browser itself is on this machine (the Vite proxy forwards the real client IP)."""
    hosts = [request.client.host if request.client else ""]
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        hosts += [h.strip() for h in fwd.split(",")]
    for host in hosts:
        try:
            if not ipaddress.ip_address(host).is_loopback:
                return False
        except ValueError:
            if host not in ("localhost", "testclient"):
                return False
    return True


@router.get("/config")
def auth_config(request: Request):
    return {"google": settings.google_enabled, "dev_login": settings.dev_login and _is_local(request)}


@router.get("/me")
def me(user: User = Depends(current_user)):
    return user_json(user)


class LangIn(BaseModel):
    lang: str


@router.post("/me/lang")
def set_lang(body: LangIn, user: User = Depends(current_user), session: Session = Depends(get_session)):
    user.lang = "en" if body.lang == "en" else "el"
    session.add(user)
    session.commit()
    return user_json(user)


@router.get("/google/login")
async def google_login(request: Request, client: str | None = None, challenge: str = ""):
    if not settings.google_enabled:
        raise HTTPException(400, "Google sign-in is not configured (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)")
    request.session.pop("native_challenge", None)  # left over if an earlier native sign-in was abandoned
    if client == "native":
        if not native_auth.valid_challenge(challenge):
            raise HTTPException(400, "invalid challenge")
        request.session["native_challenge"] = challenge
    redirect_uri = settings.public_url.rstrip("/") + "/api/auth/google/callback"
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/google/callback")
async def google_callback(request: Request, session: Session = Depends(get_session)):
    base = settings.public_url.rstrip("/")
    challenge = request.session.pop("native_challenge", None)
    try:
        token = await oauth.google.authorize_access_token(request)
    except OAuthError:
        return RedirectResponse(f"{NATIVE_REDIRECT}?error=oauth" if challenge else f"{base}/login?error=oauth")
    info = token.get("userinfo") or {}
    email = (info.get("email") or "").lower()
    if not email or not info.get("email_verified", False):
        return RedirectResponse(f"{NATIVE_REDIRECT}?error=email" if challenge else f"{base}/login?error=email")
    if not is_allowed(session, email):
        return RedirectResponse(f"{NATIVE_REDIRECT}?error=not_allowed" if challenge else f"{base}/login?error=not_allowed&email={email}")
    if challenge:
        user = _upsert_user(session, email, info.get("name"), info.get("picture"))
        return RedirectResponse(f"{NATIVE_REDIRECT}?code={native_auth.issue_code(session, user.id, challenge)}")
    _sign_in(request, session, email, info.get("name"), info.get("picture"))
    return RedirectResponse(f"{base}/")


class NativeTokenIn(BaseModel):
    code: str
    verifier: str


@router.post("/native/token")
def native_token(body: NativeTokenIn, session: Session = Depends(get_session)):
    uid = native_auth.redeem_code(session, body.code, body.verifier)
    user = session.get(User, uid) if uid else None
    if user is None:
        raise HTTPException(400, "invalid or expired code")
    return {"token": native_auth.issue_token(session, user.id), "user": user_json(user)}


class DevLoginIn(BaseModel):
    email: str


@router.post("/dev-login")
def dev_login(body: DevLoginIn, request: Request, session: Session = Depends(get_session)):
    if not (settings.dev_login and _is_local(request)):
        raise HTTPException(403, "dev login is only available from localhost")
    email = body.email.strip().lower()
    if not is_allowed(session, email):
        raise HTTPException(403, "this email is not on the allow-list")
    return user_json(_sign_in(request, session, email))


@router.post("/logout")
def logout(request: Request, session: Session = Depends(get_session)):
    token = _bearer(request)
    if token:
        native_auth.revoke_token(session, token)
    request.session.clear()
    return {"ok": True}
