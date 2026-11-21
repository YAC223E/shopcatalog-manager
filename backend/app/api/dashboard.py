"""Dashboard summary endpoint."""

from __future__ import annotations

from decimal import Decimal

from flask import Blueprint, current_app, jsonify
from flask_jwt_extended import jwt_required
from sqlalchemy import and_, func, or_

from ..extensions import db
from ..models import Product
from ..utils.auth import get_current_user

bp = Blueprint("dashboard", __name__, url_prefix="/api/dashboard")


@bp.get("")
@jwt_required()
def dashboard_summary():
    """Return headline inventory numbers and the lists the home page needs."""

    user = get_current_user()
    threshold = current_app.config["LOW_STOCK_THRESHOLD"]

    base = Product.query.filter_by(user_id=user.id)
    total_products = base.count()
    out_of_stock = base.filter(
        or_(Product.stock <= 0, Product.is_available.is_(False))
    ).count()
    low_stock = base.filter(
        and_(
            Product.is_available.is_(True),
            Product.stock > 0,
            Product.stock <= threshold,
        )
    ).count()
    # These states are mutually exclusive: out, low or healthy.
    in_stock = total_products - out_of_stock - low_stock

    totals = (
        db.session.query(
            func.coalesce(func.sum(Product.stock), 0),
            func.coalesce(func.sum(Product.price * Product.stock), 0),
        )
        .filter(Product.user_id == user.id)
        .one()
    )
    total_units = int(totals[0] or 0)
    inventory_value = float(totals[1] or 0)

    recent = (
        base.order_by(Product.created_at.desc(), Product.id.desc()).limit(5).all()
    )
    attention = (
        base.filter(
            or_(Product.stock <= threshold, Product.is_available.is_(False))
        )
        .order_by(Product.stock.asc(), Product.updated_at.desc())
        .limit(5)
        .all()
    )

    return jsonify(
        {
            "stats": {
                "total_products": total_products,
                "in_stock": in_stock,
                "low_stock": low_stock,
                "out_of_stock": out_of_stock,
                "inventory_value": inventory_value,
                "total_units": total_units,
            },
            "recent_products": [
                product.to_dict(low_stock_threshold=threshold) for product in recent
            ],
            "attention_products": [
                product.to_dict(low_stock_threshold=threshold)
                for product in attention
            ],
            "low_stock_threshold": threshold,
        }
    )
