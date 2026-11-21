"""Authentication endpoints.

Public routes:  register, login, refresh, logout
Protected route: me

Access tokens are short-lived JWTs returned in the response body. Refresh
tokens are opaque, rotated on every use, and stored only in an HttpOnly
cookie scoped to this blueprint's path.
"""

from __future__ import annotations

from flask import Blueprint, current_app, jsonify, make_response, request
from flask_jwt_extended import create_access_token
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from ..errors import ApiError, ValidationError, error_response
from ..extensions import db, limiter
from ..models import User
from ..services.login_guard import (
    get_lockout_seconds,
    record_failed_login,
    record_locked_login,
    record_successful_login,
)
from ..services.passwords import burn_password_check
from ..services.sessions import (
    clear_refresh_cookie,
    create_refresh_session,
    revoke_refresh_session,
    rotate_refresh_session,
    set_refresh_cookie,
)
from ..utils.auth import get_current_user
from ..utils.security import enforce_cookie_origin
from ..utils.validators import (
    get_json_object,
    validate_login,
    validate_registration,
)

bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _invalid_credentials() -> ApiError:
    """One generic message for every credential failure (no enumeration)."""

    return ApiError(401, "L’adresse e-mail ou le mot de passe est incorrect.", "invalid_credentials")


def _access_token(user: User) -> str:
    return create_access_token(
        identity=str(user.id),
        additional_claims={"token_use": "access"},
    )


def _session_response(user: User, status_code: int = 200):
    """Return an access token and start a fresh refresh-session family."""

    raw_refresh_token, _ = create_refresh_session(user)
    db.session.commit()

    response = make_response(
        jsonify(
            {
                "access_token": _access_token(user),
                "token_type": "Bearer",
                "user": user.to_dict(),
            }
        ),
        status_code,
    )
    set_refresh_cookie(response, raw_refresh_token)
    return response


def _error_with_cleared_cookie(error: ApiError):
    response, status = error_response(
        error.status_code, error.message, error.code, error.details
    )
    clear_refresh_cookie(response)
    return response, status


@bp.post("/register")
@limiter.limit("5 per hour")
def register():
    """Create the shop owner account and sign them in immediately."""

    enforce_cookie_origin()
    payload = get_json_object()
    email, shop_name, password = validate_registration(payload)

    if User.query.filter_by(email=email).first() is not None:
        raise ValidationError(
            "Un compte existe déjà avec cette adresse e-mail.",
            {"email": "Cette adresse e-mail est déjà enregistrée."},
        )

    user = User(email=email, shop_name=shop_name)
    user.set_password(password)
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError:
        # Handles a simultaneous registration with the same email.
        db.session.rollback()
        raise ValidationError(
            "Un compte existe déjà avec cette adresse e-mail.",
            {"email": "Cette adresse e-mail est déjà enregistrée."},
        ) from None

    return _session_response(user, 201)


@bp.post("/login")
@limiter.limit("10 per minute")
@limiter.limit("60 per hour")
def login():
    """Verify credentials and start a refresh session."""

    enforce_cookie_origin()
    payload = get_json_object()
    email, password = validate_login(payload)

    retry_after = get_lockout_seconds(email)
    if retry_after:
        record_locked_login(email)
        raise ApiError(
            429,
            "Trop de tentatives de connexion. Patientez quelques minutes, puis réessayez.",
            "account_locked",
            {"retry_after_seconds": retry_after},
        )

    user = User.query.filter_by(email=email).first()
    if user is None:
        # Run a real hash comparison so unknown emails take similar time.
        burn_password_check(password)
        record_failed_login(email)
        raise _invalid_credentials()

    if not user.check_password(password):
        record_failed_login(email, user=user)
        raise _invalid_credentials()

    # check_password may have upgraded a legacy hash; this commit persists it
    # and clears the failure counter in one step.
    record_successful_login(email, user=user)
    return _session_response(user)


@bp.post("/refresh")
@limiter.limit("60 per minute")
def refresh():
    """Rotate the refresh cookie and return a new access token."""

    enforce_cookie_origin()
    raw_refresh_token = request.cookies.get(
        current_app.config["REFRESH_COOKIE_NAME"]
    )

    try:
        user, new_refresh_token = rotate_refresh_session(raw_refresh_token)
    except ApiError as error:
        return _error_with_cleared_cookie(error)

    response = make_response(
        jsonify(
            {
                "access_token": _access_token(user),
                "token_type": "Bearer",
                "user": user.to_dict(),
            }
        )
    )
    set_refresh_cookie(response, new_refresh_token)
    return response


@bp.get("/me")
def me():
    """Return the authenticated user's profile. Requires a valid access JWT."""

    user = get_current_user()
    return jsonify({"user": user.to_dict()})


@bp.post("/logout")
@limiter.limit("30 per minute")
def logout():
    """Revoke the current refresh family and clear its cookie."""

    enforce_cookie_origin()
    raw_refresh_token = request.cookies.get(
        current_app.config["REFRESH_COOKIE_NAME"]
    )

    try:
        revoke_refresh_session(raw_refresh_token)
    except SQLAlchemyError:
        # Logging out locally must still succeed if revocation hits a DB issue.
        db.session.rollback()
        current_app.logger.exception("Could not revoke refresh session")

    response = make_response(jsonify({"message": "Vous êtes déconnecté."}))
    clear_refresh_cookie(response)
    return response
