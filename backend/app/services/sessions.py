"""Opaque refresh-token sessions with rotation and reuse detection."""

from __future__ import annotations

import hashlib
import secrets
import uuid

from flask import Response, current_app

from ..errors import ApiError
from ..extensions import db
from ..models import RefreshToken, User
from ..utils.security import request_ip, request_user_agent
from ..utils.time import utcnow

_TOKEN_BYTES = 48  # ~64 URL-safe characters of entropy.


def hash_refresh_token(raw_token: str) -> str:
    """Refresh tokens are high-entropy, so a plain SHA-256 digest is enough."""

    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def invalid_refresh_error() -> ApiError:
    return ApiError(
        401,
        "Votre session a pris fin. Veuillez vous reconnecter.",
        "invalid_refresh_token",
    )


def _revoke_family(family_id: str, now=None) -> None:
    now = now or utcnow()
    (
        RefreshToken.query.filter_by(family_id=family_id, revoked_at=None).update(
            {RefreshToken.revoked_at: now}, synchronize_session=False
        )
    )


def _prune_user_sessions(user_id: int) -> None:
    """Revoke expired sessions and cap how many devices can stay signed in."""

    now = utcnow()
    (
        RefreshToken.query.filter(
            RefreshToken.user_id == user_id,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.expires_at <= now,
        ).update({RefreshToken.revoked_at: now}, synchronize_session=False)
    )

    maximum = max(
        1, int(current_app.config.get("REFRESH_MAX_ACTIVE_SESSIONS", 10))
    )
    active = (
        RefreshToken.query.filter_by(user_id=user_id, revoked_at=None)
        .order_by(RefreshToken.created_at.asc(), RefreshToken.id.asc())
        .all()
    )
    # Leave room for the session that is about to be created.
    for token in active[: max(0, len(active) - (maximum - 1))]:
        token.revoked_at = now


def create_refresh_session(
    user: User,
    *,
    family_id: str | None = None,
) -> tuple[str, RefreshToken]:
    """Create a refresh token and stage it in the current DB session."""

    _prune_user_sessions(user.id)
    raw_token = secrets.token_urlsafe(_TOKEN_BYTES)
    record = RefreshToken(
        user_id=user.id,
        token_hash=hash_refresh_token(raw_token),
        family_id=family_id or str(uuid.uuid4()),
        expires_at=utcnow() + current_app.config["REFRESH_TOKEN_EXPIRES"],
        ip_address=request_ip(),
        user_agent=request_user_agent(),
    )
    db.session.add(record)
    return raw_token, record


def rotate_refresh_session(raw_token: str | None) -> tuple[User, str]:
    """Exchange a valid refresh cookie for a new one.

    Every refresh rotates the token. Presenting an already-used token is
    treated as possible theft, so the whole token family is revoked.
    """

    if not raw_token:
        raise invalid_refresh_error()

    record = RefreshToken.query.filter_by(
        token_hash=hash_refresh_token(raw_token)
    ).first()
    if record is None:
        raise invalid_refresh_error()

    now = utcnow()

    if record.revoked_at is not None:
        _revoke_family(record.family_id, now)
        db.session.commit()
        raise invalid_refresh_error()

    if record.is_expired():
        record.revoked_at = now
        db.session.commit()
        raise invalid_refresh_error()

    user = db.session.get(User, record.user_id)
    if user is None:
        _revoke_family(record.family_id, now)
        db.session.commit()
        raise invalid_refresh_error()

    record.revoked_at = now
    record.last_used_at = now
    new_raw_token, _ = create_refresh_session(
        user, family_id=record.family_id
    )
    db.session.commit()
    return user, new_raw_token


def revoke_refresh_session(raw_token: str | None) -> None:
    """Revoke the session family for a refresh cookie (idempotent logout)."""

    if not raw_token:
        return
    record = RefreshToken.query.filter_by(
        token_hash=hash_refresh_token(raw_token)
    ).first()
    if record is None:
        return
    _revoke_family(record.family_id)
    db.session.commit()


def _cookie_options() -> dict:
    config = current_app.config
    options = {
        "path": config["REFRESH_COOKIE_PATH"],
        "secure": bool(config["REFRESH_COOKIE_SECURE"]),
        "httponly": True,
        "samesite": config["REFRESH_COOKIE_SAMESITE"],
    }
    domain = config.get("REFRESH_COOKIE_DOMAIN")
    if domain:
        options["domain"] = domain
    return options


def set_refresh_cookie(response: Response, raw_token: str) -> Response:
    config = current_app.config
    response.set_cookie(
        config["REFRESH_COOKIE_NAME"],
        raw_token,
        max_age=int(config["REFRESH_TOKEN_EXPIRES"].total_seconds()),
        **_cookie_options(),
    )
    return response


def clear_refresh_cookie(response: Response) -> Response:
    config = current_app.config
    response.delete_cookie(
        config["REFRESH_COOKIE_NAME"],
        **_cookie_options(),
    )
    return response
