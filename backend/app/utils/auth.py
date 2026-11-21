"""JWT-aware request helpers."""

from __future__ import annotations

from flask_jwt_extended import get_jwt_identity, jwt_required

from ..errors import ApiError
from ..extensions import db
from ..models import User


@jwt_required()
def get_current_user() -> User:
    """Return the authenticated shop owner.

    Protected blueprints only expose routes to authenticated requests, so a
    missing user here usually means the account was deleted after the token
    was issued.
    """

    identity = get_jwt_identity()
    try:
        user_id = int(identity)
    except (TypeError, ValueError):
        raise ApiError(401, "Votre session n’est pas valide. Veuillez vous reconnecter.", "invalid_token") from None

    user = db.session.get(User, user_id)
    if user is None:
        raise ApiError(
            401,
            "Votre compte est introuvable. Veuillez vous reconnecter.",
            "user_not_found",
        )
    return user
