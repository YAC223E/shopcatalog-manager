"""Product and inventory model."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy import CheckConstraint

from ..extensions import db
from ..utils.time import to_iso, utcnow


class Product(db.Model):
    """A product belonging to one shop owner.

    The model is intentionally catalog-friendly: every read endpoint scopes
    records by owner, while the fields needed for a future public catalog
    (name, description, price, stock state, category and image) already live
    on this table. A Version 2 public endpoint can reuse ``to_dict`` without
    a schema change.
    """

    __tablename__ = "products"
    __table_args__ = (
        CheckConstraint("price >= 0", name="ck_products_price_non_negative"),
        CheckConstraint("stock >= 0", name="ck_products_stock_non_negative"),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=False, default="")
    price = db.Column(db.Numeric(12, 2), nullable=False)
    stock = db.Column(db.Integer, nullable=False, default=0)
    category = db.Column(db.String(80), nullable=False, default="Autre", index=True)
    image_url = db.Column(db.String(500), nullable=True)
    is_available = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow
    )
    updated_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    owner = db.relationship("User", back_populates="products")

    def stock_status(self, low_stock_threshold: int = 5) -> str:
        """Return one of ``in_stock``, ``low_stock`` or ``out_of_stock``.

        A paused/unavailable product is treated as out of stock so the owner
        immediately sees that it cannot be sold. Stock of zero is sold out
        even when the listing itself is still active.
        """

        if not self.is_available or self.stock <= 0:
            return "out_of_stock"
        if self.stock <= low_stock_threshold:
            return "low_stock"
        return "in_stock"

    def to_dict(self, low_stock_threshold: int = 5) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "price": float(self.price) if isinstance(self.price, Decimal) else self.price,
            "stock": self.stock,
            "category": self.category,
            "image_url": self.image_url,
            "is_available": self.is_available,
            "stock_status": self.stock_status(low_stock_threshold),
            "created_at": to_iso(self.created_at),
            "updated_at": to_iso(self.updated_at),
        }

    def __repr__(self) -> str:
        return f"<Product {self.name} ({self.stock} in stock)>"
