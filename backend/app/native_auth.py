"""Sign-in for the native app: one-time login codes (PKCE) and long-lived API tokens. Only hashes are stored."""
from __future__ import annotations

import base64
import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete
from sqlmodel import Session

from .models import ApiToken, NativeLoginCode, utcnow

CODE_TTL = timedelta(seconds=60)
TOKEN_IDLE = timedelta(days=180)
_CHALLENGE = re.compile(r"[A-Za-z0-9_-]{43}")


def _hash(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def _utc(dt: datetime) -> datetime:
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt  # SQLite drops the timezone


def valid_challenge(challenge: str) -> bool:
    return _CHALLENGE.fullmatch(challenge) is not None


def issue_code(session: Session, user_id: int, challenge: str) -> str:
    session.exec(delete(NativeLoginCode).where(NativeLoginCode.expires_at < utcnow()))
    code = secrets.token_urlsafe(32)
    session.add(NativeLoginCode(code_hash=_hash(code), user_id=user_id, challenge=challenge, expires_at=utcnow() + CODE_TTL))
    session.commit()
    return code


def redeem_code(session: Session, code: str, verifier: str) -> int | None:
    """The user id for a valid code and verifier. Any attempt uses the code up."""
    row = session.get(NativeLoginCode, _hash(code))
    if row is None:
        return None
    user_id, challenge, expires_at = row.user_id, row.challenge, _utc(row.expires_at)
    session.expunge(row)
    # The delete decides who wins when the same code arrives twice at once.
    deleted = session.exec(delete(NativeLoginCode).where(NativeLoginCode.code_hash == _hash(code))).rowcount
    session.commit()
    if deleted != 1 or expires_at < utcnow():
        return None
    actual = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    return user_id if hmac.compare_digest(actual, challenge) else None


def issue_token(session: Session, user_id: int) -> str:
    session.exec(delete(ApiToken).where(ApiToken.last_used_at < utcnow() - TOKEN_IDLE))
    token = secrets.token_urlsafe(32)
    session.add(ApiToken(token_hash=_hash(token), user_id=user_id))
    session.commit()
    return token


def user_id_for_token(session: Session, token: str) -> int | None:
    row = session.get(ApiToken, _hash(token))
    if row is None:
        return None
    user_id, idle = row.user_id, utcnow() - _utc(row.last_used_at)
    if idle > TOKEN_IDLE:
        revoke_token(session, token)
        return None
    if idle > timedelta(days=1):  # once a day is enough, so reads don't become writes
        row.last_used_at = utcnow()
        session.add(row)
        session.commit()
    return user_id


def revoke_token(session: Session, token: str) -> None:
    session.exec(delete(ApiToken).where(ApiToken.token_hash == _hash(token)))
    session.commit()
