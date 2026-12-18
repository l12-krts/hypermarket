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

from .config import get_settings
from .db import get_session
from .models import AllowedEmail, User, utcnow

router = APIRouter(prefix="/api/auth", tags=["auth"])
settings = get_settings()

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


def current_user(request: Request, session: Session = Depends(get_session)) -> User:
    uid = request.session.get("uid")
    user = session.get(User, uid) if uid else None
    if user is None:
        raise HTTPException(401, "not signed in")
    if not is_allowed(session, user.email):  # removed from the allow-list since signing in
        request.session.clear()
        raise HTTPException(403, "not allowed")
    return user


def admin_user(user: User = Depends(current_user)) -> User:
    if not is_admin_email(user.email):
        raise HTTPException(403, "admin only")
    return user


def _sign_in(request: Request, session: Session, email: str, name: str | None = None, picture: str | None = None) -> User:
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
async def google_login(request: Request):
    if not settings.google_enabled:
        raise HTTPException(400, "Google sign-in is not configured (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)")
    redirect_uri = settings.public_url.rstrip("/") + "/api/auth/google/callback"
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/google/callback")
async def google_callback(request: Request, session: Session = Depends(get_session)):
    base = settings.public_url.rstrip("/")
    try:
        token = await oauth.google.authorize_access_token(request)
    except OAuthError:
        return RedirectResponse(f"{base}/login?error=oauth")
    info = token.get("userinfo") or {}
    email = (info.get("email") or "").lower()
    if not email or not info.get("email_verified", False):
        return RedirectResponse(f"{base}/login?error=email")
    if not is_allowed(session, email):
        return RedirectResponse(f"{base}/login?error=not_allowed&email={email}")
    _sign_in(request, session, email, info.get("name"), info.get("picture"))
    return RedirectResponse(f"{base}/")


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
def logout(request: Request):
    request.session.clear()
    return {"ok": True}
