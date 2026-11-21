"""Login throttling and failed-attempt auditing."""

from __future__ import annotations

import math
from datetime import timedelta

from flask import current_app

from ..extensions import db
from ..models import LoginAttempt, LoginThrottle, User
from ..utils.security import (
    hash_identifier,
    request_ip,
    request_user_agent,
)
from ..utils.time import ensure_utc, utcnow


def get_lockout_seconds(identifier: str) -> int:
    """Return remaining lockout seconds for an identifier, or zero."""

    record = LoginThrottle.query.filter_by(
        identifier_hash=hash_identifier(identifier)
    ).first()
    if record is None or record.locked_until is None:
        return 0
    remaining = (ensure_utc(record.locked_until) - utcnow()).total_seconds()
    if remaining <= 0:
        return 0
    return max(1, math.ceil(remaining))


def _write_attempt(
    identifier: str,
    *,
    user: User | None,
    success: bool,
    reason: str,
) -> None:
    db.session.add(
        LoginAttempt(
            email_hash=hash_identifier(identifier),
            user_id=user.id if user else None,
            ip_address=request_ip(),
            user_agent=request_user_agent(),
            success=success,
            reason=reason,
        )
    )


def record_failed_login(
    identifier: str,
    *,
    user: User | None = None,
    reason: str = "invalid_credentials",
) -> bool:
    """Increment the failure counter and lock the identifier if needed.

    Returns ``True`` when this failure triggered a lockout. Committing here
    also persists any password-hash upgrade attempted by the caller.
    """

    config = current_app.config
    now = utcnow()
    window = timedelta(minutes=int(config["LOGIN_FAILURE_WINDOW_MINUTES"]))
    max_attempts = int(config["MAX_FAILED_LOGIN_ATTEMPTS"])
    lockout = timedelta(minutes=int(config["ACCOUNT_LOCKOUT_MINUTES"]))

    record = LoginThrottle.query.filter_by(
        identifier_hash=hash_identifier(identifier)
    ).first()
    if record is None:
        record = LoginThrottle(
            identifier_hash=hash_identifier(identifier),
            failed_attempts=0,
        )
        db.session.add(record)

    if record.locked_until is not None and ensure_utc(record.locked_until) <= now:
        # A previous lockout has elapsed: start a fresh set of attempts.
        record.failed_attempts = 0
        record.locked_until = None

    if (
        record.last_failed_at is not None
        and ensure_utc(record.last_failed_at) < now - window
    ):
        record.failed_attempts = 0

    record.failed_attempts = int(record.failed_attempts or 0) + 1
    record.last_failed_at = now

    locked = record.failed_attempts >= max_attempts
    if locked:
        record.locked_until = now + lockout

    _write_attempt(identifier, user=user, success=False, reason=reason)
    db.session.commit()

    current_app.logger.warning(
        "Login failed identifier=%s user=%s ip=%s reason=%s attempts=%s",
        hash_identifier(identifier)[:12],
        user.id if user else "-",
        request_ip() or "-",
        reason,
        record.failed_attempts,
    )
    return locked


def record_locked_login(identifier: str, *, user: User | None = None) -> None:
    """Record an attempt rejected because the identifier is locked."""

    _write_attempt(identifier, user=user, success=False, reason="locked")
    db.session.commit()
    current_app.logger.warning(
        "Login blocked during lockout identifier=%s ip=%s",
        hash_identifier(identifier)[:12],
        request_ip() or "-",
    )


def record_successful_login(identifier: str, *, user: User) -> None:
    """Clear the failure counter and record a successful sign-in."""

    (
        LoginThrottle.query.filter_by(
            identifier_hash=hash_identifier(identifier)
        ).delete(synchronize_session=False)
    )
    _write_attempt(identifier, user=user, success=True, reason="success")
    db.session.commit()
