"""Security-related models for refresh sessions and login throttling."""

from __future__ import annotations

from sqlalchemy import Index

from ..extensions import db
from ..utils.time import ensure_utc, utcnow


class RefreshToken(db.Model):
    """A server-side refresh session.

    Only a SHA-256 digest of the opaque refresh token is stored. Rotation
    replaces the record on each successful refresh while keeping a family id
    so suspicious reuse can be handled.
    """

    __tablename__ = "refresh_tokens"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    token_hash = db.Column(db.String(64), nullable=False, unique=True, index=True)
    family_id = db.Column(db.String(36), nullable=False, index=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    expires_at = db.Column(db.DateTime(timezone=True), nullable=False, index=True)
    revoked_at = db.Column(db.DateTime(timezone=True), nullable=True)
    last_used_at = db.Column(db.DateTime(timezone=True), nullable=True)
    ip_address = db.Column(db.String(45), nullable=True)
    user_agent = db.Column(db.String(255), nullable=True)

    def is_active(self) -> bool:
        return self.revoked_at is None and ensure_utc(self.expires_at) > utcnow()

    def is_expired(self) -> bool:
        return ensure_utc(self.expires_at) <= utcnow()

    def __repr__(self) -> str:
        return f"<RefreshToken user={self.user_id} family={self.family_id}>"


class LoginThrottle(db.Model):
    """Failed-attempt counters keyed by a hash of the submitted email.

    Throttling is deliberately applied to the identifier rather than only to
    existing users. That makes lockout behavior identical for real and
    non-existent accounts, which avoids an email-enumeration signal.
    """

    __tablename__ = "login_throttles"

    id = db.Column(db.Integer, primary_key=True)
    identifier_hash = db.Column(
        db.String(64), nullable=False, unique=True, index=True
    )
    failed_attempts = db.Column(db.Integer, nullable=False, default=0)
    last_failed_at = db.Column(db.DateTime(timezone=True), nullable=True)
    locked_until = db.Column(db.DateTime(timezone=True), nullable=True)
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    def __repr__(self) -> str:
        return f"<LoginThrottle failures={self.failed_attempts}>"


class LoginAttempt(db.Model):
    """Privacy-conscious audit trail for authentication attempts."""

    __tablename__ = "login_attempts"
    __table_args__ = (
        Index("ix_login_attempts_email_created", "email_hash", "created_at"),
    )

    id = db.Column(db.Integer, primary_key=True)
    email_hash = db.Column(db.String(64), nullable=False)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    ip_address = db.Column(db.String(45), nullable=True)
    user_agent = db.Column(db.String(255), nullable=True)
    success = db.Column(db.Boolean, nullable=False, default=False)
    reason = db.Column(db.String(40), nullable=True)
    created_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, index=True
    )

    def __repr__(self) -> str:
        return f"<LoginAttempt success={self.success} at={self.created_at}>"
