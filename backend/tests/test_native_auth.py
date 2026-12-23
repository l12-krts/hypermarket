import base64
import hashlib
from datetime import timedelta

from app import native_auth as na
from app.models import ApiToken, NativeLoginCode, utcnow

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
