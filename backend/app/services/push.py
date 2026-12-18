"""Web Push (VAPID). Keys come from env, or are generated once and kept in data/vapid.json."""
from __future__ import annotations

import base64
import json
import logging
from functools import lru_cache

from sqlmodel import Session, select

from ..config import get_settings
from ..models import Notification, PushSubscription

log = logging.getLogger("hypermarket.push")


@lru_cache
def vapid_keys() -> tuple[str, str]:
    """(public key for the browser, private key PEM/base64 for pywebpush)."""
    s = get_settings()
    if s.vapid_public_key and s.vapid_private_key:
        return s.vapid_public_key, s.vapid_private_key
    path = s.data_dir / "vapid.json"
    if path.exists():
        d = json.loads(path.read_text())
        return d["public"], d["private"]
    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import ec

    key = ec.generate_private_key(ec.SECP256R1())
    priv = key.private_numbers().private_value.to_bytes(32, "big")
    pub = key.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
    b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode()  # noqa: E731
    d = {"public": b64(pub), "private": b64(priv)}
    s.data_dir.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(d))
    log.info("generated VAPID keys in %s", path)
    return d["public"], d["private"]


def notify(session: Session, user_id: int, title: str, body: str, url: str | None = None, product_id: int | None = None) -> None:
    """Store an in-app notification and push it to every device the user subscribed."""
    session.add(Notification(user_id=user_id, title=title, body=body, url=url, product_id=product_id))
    session.commit()
    subs = session.exec(select(PushSubscription).where(PushSubscription.user_id == user_id)).all()
    if not subs:
        return
    from pywebpush import WebPushException, webpush

    _, private = vapid_keys()
    payload = json.dumps({"title": title, "body": body, "url": url or "/"})
    for sub in subs:
        try:
            webpush(
                subscription_info={"endpoint": sub.endpoint, "keys": {"p256dh": sub.p256dh, "auth": sub.auth}},
                data=payload, vapid_private_key=private, vapid_claims={"sub": get_settings().vapid_subject}, ttl=86400,
            )
        except WebPushException as e:
            status = getattr(e.response, "status_code", None)
            if status in (404, 410):  # subscription expired
                session.delete(sub)
                session.commit()
            else:
                log.warning("push failed: %s", e)
        except Exception as e:  # noqa: BLE001
            log.warning("push failed: %s", e)
