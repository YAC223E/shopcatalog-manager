"""Request parsing and validation helpers.

Validation deliberately collects every field error before raising so the
frontend can highlight all problems at once.
"""

from __future__ import annotations

import re
from decimal import Decimal, InvalidOperation

from email_validator import EmailNotValidError, validate_email
from flask import request
from werkzeug.datastructures import MultiDict

from ..errors import ApiError, ValidationError

MAX_PRICE = Decimal("99999999.99")
MAX_STOCK = 1_000_000

PASSWORD_MIN_LENGTH = 8
PASSWORD_MAX_LENGTH = 128
PASSWORD_POLICY_MESSAGE = (
    "Utilisez au moins 8 caractères, avec une lettre, un chiffre et un symbole."
)

# NUL and most ASCII control characters are removed from every stored string.
# Tab and newlines are kept for multi-line descriptions, then normalized.
_CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_WHITESPACE = re.compile(r"\s+")


def get_json_object() -> dict:
    """Return a JSON object body or raise a readable 400 error."""

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        raise ApiError(
            400,
            "Envoyez un objet JSON valide dans le corps de la requête.",
            "invalid_request",
        )
    return payload


def clean_text(value: object) -> str:
    """Return plain text with control characters removed.

    Output encoding is handled by React, so stored text stays literal (an
    apostrophe or an ampersand is not HTML-escaped here).
    """

    if value is None:
        return ""
    text = str(value).replace("\r\n", "\n").replace("\r", "\n")
    return _CONTROL_CHARS.sub("", text).strip()


def clean_single_line(value: object) -> str:
    """Normalize a field that should never contain line breaks."""

    return _WHITESPACE.sub(" ", clean_text(value)).strip()


def password_policy_error(password: object) -> str | None:
    """Return the first password-policy problem, or ``None`` when valid."""

    if not isinstance(password, str) or not password:
        return PASSWORD_POLICY_MESSAGE
    if len(password) < PASSWORD_MIN_LENGTH:
        return PASSWORD_POLICY_MESSAGE
    if len(password) > PASSWORD_MAX_LENGTH:
        return f"Le mot de passe doit contenir {PASSWORD_MAX_LENGTH} caractères ou moins."
    has_letter = any(character.isalpha() for character in password)
    has_number = any(character.isdigit() for character in password)
    has_symbol = any(
        not character.isalnum() and not character.isspace()
        for character in password
    )
    if not (has_letter and has_number and has_symbol):
        return PASSWORD_POLICY_MESSAGE
    return None


def validate_email_address(value: object) -> str:
    raw = clean_single_line(value).lower()
    if not raw:
        raise ValidationError(
            "Veuillez vérifier les champs signalés.", {"email": "Indiquez votre adresse e-mail."}
        )
    if len(raw) > 255:
        raise ValidationError(
            "Veuillez vérifier les champs signalés.",
            {"email": "L’adresse e-mail doit contenir 255 caractères ou moins."},
        )
    try:
        result = validate_email(raw, check_deliverability=False)
    except EmailNotValidError:
        raise ValidationError(
            "Veuillez vérifier les champs signalés.",
            {"email": "Indiquez une adresse e-mail valide."},
        ) from None
    return result.normalized.lower()


def validate_registration(payload: dict) -> tuple[str, str, str]:
    errors: dict[str, str] = {}
    email = ""
    shop_name = ""
    password = ""

    try:
        email = validate_email_address(payload.get("email"))
    except ValidationError as error:
        errors.update(error.details or {})

    shop_name = clean_single_line(payload.get("shop_name"))
    if len(shop_name) < 2:
        errors["shop_name"] = "Le nom de la boutique doit contenir au moins 2 caractères."
    elif len(shop_name) > 120:
        errors["shop_name"] = "Le nom de la boutique doit contenir 120 caractères ou moins."

    raw_password = payload.get("password")
    password = raw_password if isinstance(raw_password, str) else ""
    password_error = password_policy_error(password)
    if password_error:
        errors["password"] = password_error

    if errors:
        raise ValidationError("Veuillez vérifier les champs signalés.", errors)
    return email, shop_name, password


def validate_login(payload: dict) -> tuple[str, str]:
    """Validate only the shape of a login request.

    Credential correctness is intentionally not distinguished from email
    existence; the auth route always returns one generic error.
    """

    errors: dict[str, str] = {}
    email = clean_single_line(payload.get("email")).lower()
    raw_password = payload.get("password")
    password = raw_password if isinstance(raw_password, str) else ""
    if not email:
        errors["email"] = "Indiquez votre adresse e-mail."
    elif len(email) > 255:
        errors["email"] = "L’adresse e-mail doit contenir 255 caractères ou moins."
    if not password:
        errors["password"] = "Indiquez votre mot de passe."
    elif len(password) > 1024:
        errors["password"] = "Le mot de passe est trop long."
    if errors:
        raise ValidationError("Veuillez vérifier les champs signalés.", errors)
    return email, password


def parse_bool(value: object) -> bool | None:
    """Parse common JSON/form boolean representations."""

    if isinstance(value, bool):
        return value
    if isinstance(value, int) and value in (0, 1):
        return bool(value)
    if isinstance(value, str):
        normalized = value.strip().lower()
        if normalized in {"true", "1", "yes", "on"}:
            return True
        if normalized in {"false", "0", "no", "off"}:
            return False
    return None


def _parse_price(raw: object, errors: dict[str, str]) -> Decimal:
    text = clean_text(raw).replace(" ", "")
    if not text:
        errors["price"] = "Indiquez un prix de vente."
        return Decimal("0")
    if text.count(".") > 1:
        errors["price"] = "Indiquez un prix valide, par exemple 12500."
        return Decimal("0")
    try:
        price = Decimal(text)
    except InvalidOperation:
        errors["price"] = "Indiquez un prix valide, par exemple 12500."
        return Decimal("0")
    if not price.is_finite() or price < 0:
        errors["price"] = "Le prix ne peut pas être négatif."
        return Decimal("0")
    if price > MAX_PRICE:
        errors["price"] = "Ce prix est trop élevé."
        return Decimal("0")
    return price.quantize(Decimal("0.01"))


def _parse_stock(raw: object, errors: dict[str, str]) -> int:
    text = clean_text(raw)
    if not text:
        errors["stock"] = "Indiquez une quantité en stock."
        return 0
    if not text.isdigit():
        errors["stock"] = "Le stock doit être un nombre entier, égal ou supérieur à 0."
        return 0
    stock = int(text)
    if stock > MAX_STOCK:
        errors["stock"] = "Cette quantité de stock est trop élevée."
        return 0
    return stock


def parse_product_form(
    form: MultiDict, existing=None
) -> dict:
    """Validate a product form.

    ``existing`` enables partial updates: omitted fields keep their current
    values. The dashboard always submits the complete form.
    """

    errors: dict[str, str] = {}

    if "name" in form or existing is None:
        name = clean_single_line(form.get("name"))
        if len(name) < 2:
            errors["name"] = "Le nom du produit doit contenir au moins 2 caractères."
        elif len(name) > 160:
            errors["name"] = "Le nom du produit doit contenir 160 caractères ou moins."
    else:
        name = existing.name

    if "description" in form or existing is None:
        description = clean_text(form.get("description"))
        if len(description) > 2000:
            errors["description"] = "La description doit contenir 2000 caractères ou moins."
    else:
        description = existing.description

    if "price" in form or existing is None:
        price = _parse_price(form.get("price"), errors)
    else:
        price = existing.price

    if "stock" in form or existing is None:
        stock = _parse_stock(form.get("stock"), errors)
    else:
        stock = existing.stock

    if "category" in form or existing is None:
        category = clean_single_line(form.get("category")) or "Autre"
        if len(category) > 80:
            errors["category"] = "La catégorie doit contenir 80 caractères ou moins."
    else:
        category = existing.category

    if errors:
        raise ValidationError("Veuillez vérifier les champs signalés.", errors)

    return {
        "name": name,
        "description": description,
        "price": price,
        "stock": stock,
        "category": category,
    }


def parse_positive_int(
    value: object, *, default: int, minimum: int = 1, maximum: int = 100
) -> int:
    """Parse a query-string integer, falling back to a safe default."""

    try:
        number = int(str(value))
    except (TypeError, ValueError):
        return default
    return max(minimum, min(maximum, number))
