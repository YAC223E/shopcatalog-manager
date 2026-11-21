"""Product and inventory endpoints.

All routes are owner-scoped. A future public catalog can reuse the Product
model and its serializer while adding a separate, explicitly public blueprint.
"""

from __future__ import annotations

from decimal import Decimal

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import jwt_required
from sqlalchemy import and_, func, or_
from sqlalchemy.exc import SQLAlchemyError

from ..errors import ApiError, ValidationError
from ..extensions import db
from ..models import Product
from ..services.image_service import delete_product_image, save_product_image
from ..utils.auth import get_current_user
from ..utils.validators import (
    MAX_STOCK,
    clean_single_line,
    get_json_object,
    parse_bool,
    parse_positive_int,
    parse_product_form,
)

bp = Blueprint("products", __name__, url_prefix="/api/products")

SORT_OPTIONS = {
    "newest": lambda: Product.created_at.desc(),
    "oldest": lambda: Product.created_at.asc(),
    "name_asc": lambda: func.lower(Product.name).asc(),
    "name_desc": lambda: func.lower(Product.name).desc(),
    "price_asc": lambda: Product.price.asc(),
    "price_desc": lambda: Product.price.desc(),
    "stock_asc": lambda: Product.stock.asc(),
    "stock_desc": lambda: Product.stock.desc(),
}
STOCK_FILTERS = {"all", "in_stock", "low_stock", "out_of_stock"}


@bp.before_request
@jwt_required()
def protect_products():
    """Every product route requires a valid access token."""


def _owned_product(product_id: int, user_id: int) -> Product:
    product = Product.query.filter_by(id=product_id, user_id=user_id).first()
    if product is None:
        raise ApiError(404, "Produit introuvable.", "product_not_found")
    return product


def _current_threshold() -> int:
    return current_app.config["LOW_STOCK_THRESHOLD"]


def _escape_like(value: str) -> str:
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


@bp.get("")
def list_products():
    user = get_current_user()
    args = request.args

    query = Product.query.filter_by(user_id=user.id)

    search = clean_single_line(args.get("q"))
    if search:
        pattern = f"%{_escape_like(search)}%"
        query = query.filter(
            or_(
                Product.name.ilike(pattern, escape="\\"),
                Product.description.ilike(pattern, escape="\\"),
                Product.category.ilike(pattern, escape="\\"),
            )
        )

    category = clean_single_line(args.get("category"))
    if category and category.lower() != "all":
        query = query.filter(func.lower(Product.category) == category.lower())

    stock_filter = clean_single_line(args.get("stock")).lower() or "all"
    if stock_filter not in STOCK_FILTERS:
        raise ValidationError(
            "Filtre de stock invalide.",
            {"stock": "Choisissez all, in_stock, low_stock ou out_of_stock."},
        )

    threshold = _current_threshold()
    is_listed = Product.is_available.is_(True)
    if stock_filter == "out_of_stock":
        query = query.filter(or_(Product.stock <= 0, Product.is_available.is_(False)))
    elif stock_filter == "low_stock":
        query = query.filter(
            and_(
                is_listed,
                Product.stock > 0,
                Product.stock <= threshold,
            )
        )
    elif stock_filter == "in_stock":
        query = query.filter(and_(is_listed, Product.stock > 0))

    sort = clean_single_line(args.get("sort")).lower() or "newest"
    order = SORT_OPTIONS.get(sort, SORT_OPTIONS["newest"])
    query = query.order_by(order(), Product.id.desc())

    page = parse_positive_int(args.get("page"), default=1, minimum=1, maximum=100_000)
    per_page = parse_positive_int(
        args.get("per_page"), default=12, minimum=1, maximum=60
    )
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    return jsonify(
        {
            "items": [
                product.to_dict(low_stock_threshold=threshold)
                for product in pagination.items
            ],
            "pagination": {
                "page": pagination.page,
                "per_page": pagination.per_page,
                "total": pagination.total,
                "pages": pagination.pages,
                "has_next": pagination.has_next,
                "has_prev": pagination.has_prev,
            },
        }
    )


@bp.get("/categories")
def list_categories():
    user = get_current_user()
    rows = (
        db.session.query(Product.category, func.count(Product.id))
        .filter(Product.user_id == user.id)
        .group_by(Product.category)
        .order_by(func.lower(Product.category).asc())
        .all()
    )
    return jsonify(
        {
            "categories": [
                {"name": name, "count": count}
                for name, count in rows
                if name
            ]
        }
    )


@bp.post("")
def create_product():
    user = get_current_user()
    fields = parse_product_form(request.form)

    image_url = save_product_image(request.files.get("image"))
    product = Product(user_id=user.id, image_url=image_url, **fields)
    db.session.add(product)
    try:
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        delete_product_image(image_url)
        raise

    return (
        jsonify({"product": product.to_dict(_current_threshold())}),
        201,
    )


@bp.get("/<int:product_id>")
def get_product(product_id: int):
    user = get_current_user()
    product = _owned_product(product_id, user.id)
    return jsonify({"product": product.to_dict(_current_threshold())})


@bp.patch("/<int:product_id>")
def update_product(product_id: int):
    user = get_current_user()
    product = _owned_product(product_id, user.id)
    fields = parse_product_form(request.form, existing=product)

    new_image = request.files.get("image")
    new_image_url = save_product_image(new_image) if new_image else None
    old_image_url = product.image_url

    for key, value in fields.items():
        setattr(product, key, value)
    if new_image_url:
        product.image_url = new_image_url

    try:
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        if new_image_url:
            delete_product_image(new_image_url)
        raise

    if new_image_url and old_image_url:
        delete_product_image(old_image_url)

    return jsonify({"product": product.to_dict(_current_threshold())})


@bp.delete("/<int:product_id>")
def delete_product(product_id: int):
    user = get_current_user()
    product = _owned_product(product_id, user.id)
    image_url = product.image_url

    db.session.delete(product)
    db.session.commit()
    delete_product_image(image_url)

    return "", 204


@bp.patch("/<int:product_id>/stock")
def adjust_stock(product_id: int):
    """Set stock directly or apply a relative adjustment (e.g. a sale).

    Body examples: ``{"stock": 8}`` or ``{"delta": -1}``.
    """

    user = get_current_user()
    product = _owned_product(product_id, user.id)
    payload = get_json_object()

    has_stock = "stock" in payload
    has_delta = "delta" in payload
    if has_stock == has_delta:
        raise ValidationError(
            "Indiquez soit une quantité en stock, soit une variation de stock.",
            {"stock": "Envoyez 'stock' ou 'delta', mais pas les deux."},
        )

    field = "stock" if has_stock else "delta"
    raw = payload.get(field)
    if isinstance(raw, bool) or not isinstance(raw, int):
        raise ValidationError(
            "Veuillez vérifier les champs signalés.",
            {field: "Utilisez un nombre entier."},
        )

    if field == "stock":
        if raw < 0 or raw > MAX_STOCK:
            raise ValidationError(
                "Veuillez vérifier les champs signalés.",
                {"stock": f"Le stock doit être compris entre 0 et {MAX_STOCK:,}."},
            )
        new_stock = raw
    else:
        if abs(raw) > MAX_STOCK:
            raise ValidationError(
                "Veuillez vérifier les champs signalés.",
                {"delta": "Cette variation de stock est trop importante."},
            )
        new_stock = product.stock + raw
        if new_stock < 0:
            raise ValidationError(
                "Il n’y a pas assez de stock pour cette variation.",
                {"delta": "Le stock ne peut pas descendre en dessous de zéro."},
            )
        if new_stock > MAX_STOCK:
            raise ValidationError(
                "Cette variation de stock est trop importante.",
                {"delta": f"Le stock ne peut pas dépasser {MAX_STOCK:,}."},
            )

    product.stock = new_stock
    db.session.commit()
    return jsonify({"product": product.to_dict(_current_threshold())})


@bp.patch("/<int:product_id>/availability")
def set_availability(product_id: int):
    """Mark a product as available or out of stock."""

    user = get_current_user()
    product = _owned_product(product_id, user.id)
    payload = get_json_object()

    if "is_available" not in payload:
        raise ValidationError(
            "Veuillez vérifier les champs signalés.",
            {"is_available": "Ce champ est obligatoire."},
        )
    value = parse_bool(payload.get("is_available"))
    if value is None:
        raise ValidationError(
            "Veuillez vérifier les champs signalés.",
            {"is_available": "Utilisez true ou false."},
        )

    product.is_available = value
    db.session.commit()
    return jsonify({"product": product.to_dict(_current_threshold())})
