"""Shop owner account model."""

from __future__ import annotations

from datetime import datetime

from ..extensions import db
from ..services.passwords import (
    hash_password,
    password_needs_rehash,
    verify_password,
)
from ..utils.time import to_iso, utcnow


class User(db.Model):
    """A shop owner. Version 1 supports one account per shop."""

    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    shop_name = db.Column(db.String(120), nullable=False)
    created_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow
    )

    products = db.relationship(
        "Product",
        back_populates="owner",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    def set_password(self, password: str) -> None:
        self.password_hash = hash_password(password)

    def check_password(self, password: str) -> bool:
        valid, needs_rehash = verify_password(self.password_hash, password)
        if valid and needs_rehash:
            # Callers persist the upgraded hash after a successful login.
            self.password_hash = hash_password(password)
        return valid

    def needs_password_rehash(self) -> bool:
        return password_needs_rehash(self.password_hash)

    def to_dict(self) -> dict:
        """Return the public shape of a user (never the password hash)."""

        return {
            "id": self.id,
            "email": self.email,
            "shop_name": self.shop_name,
            "created_at": to_iso(self.created_at),
        }

    def __repr__(self) -> str:
        return f"<User {self.email}>"
