"""Authentication endpoint and session-security tests."""

from __future__ import annotations

from datetime import timedelta

import pytest
from flask_jwt_extended import create_access_token
from werkzeug.security import generate_password_hash

from app.extensions import db
from app.models import LoginAttempt, LoginThrottle, RefreshToken, User
from app.utils.security import hash_identifier
from app.utils.time import utcnow

STRONG_PASSWORD = "StrongPass123!"
REFRESH_COOKIE = "shopcatalog_refresh"


def _refresh_cookie(response) -> str | None:
    for header in response.headers.getlist("Set-Cookie"):
        if header.startswith(f"{REFRESH_COOKIE}="):
            return header.split(";", 1)[0].split("=", 1)[1]
    return None


def _refresh_with(app, token: str):
    fresh_client = app.test_client()
    return fresh_client.post(
        "/api/auth/refresh",
        headers={"Cookie": f"{REFRESH_COOKIE}={token}"},
    )


def test_register_returns_token_user_and_secure_cookie(client):
    response = client.post(
        "/api/auth/register",
        json={
            "email": "  Owner@Example.com ",
            "password": STRONG_PASSWORD,
            "shop_name": "  Awa's Boutique ",
        },
    )

    assert response.status_code == 201
    payload = response.get_json()
    assert payload["access_token"]
    assert payload["token_type"] == "Bearer"
    assert payload["user"]["email"] == "owner@example.com"
    assert payload["user"]["shop_name"] == "Awa's Boutique"
    assert "password_hash" not in payload["user"]
    assert "refresh_token" not in payload

    cookie_header = next(
        header
        for header in response.headers.getlist("Set-Cookie")
        if header.startswith(f"{REFRESH_COOKIE}=")
    )
    assert "HttpOnly" in cookie_header
    assert "Path=/api/auth" in cookie_header
    assert "SameSite=Lax" in cookie_header
    assert _refresh_cookie(response)


def test_register_enforces_strong_password_policy(client):
    for password in ("short1!", "alllowercase", "NoNumbers!", "NoSymbols123"):
        response = client.post(
            "/api/auth/register",
            json={
                "email": f"owner{len(password)}-{password[:3]}@example.com",
                "password": password,
                "shop_name": "Awa's Boutique",
            },
        )
        assert response.status_code == 422, password
        assert "password" in response.get_json()["error"]["details"]


def test_register_sanitizes_control_characters(client):
    response = client.post(
        "/api/auth/register",
        json={
            "email": "owner@example.com",
            "password": STRONG_PASSWORD,
            "shop_name": "  Awa\u0000's\n Boutique  ",
        },
    )

    assert response.status_code == 201
    assert response.get_json()["user"]["shop_name"] == "Awa's Boutique"


def test_register_rejects_duplicate_email(client):
    body = {
        "email": "owner@example.com",
        "password": STRONG_PASSWORD,
        "shop_name": "Awa's Boutique",
    }
    client.post("/api/auth/register", json=body)
    response = client.post("/api/auth/register", json=body)

    assert response.status_code == 422
    assert "déjà enregistrée" in response.get_json()["error"]["details"]["email"]


def test_register_validates_all_fields(client):
    response = client.post(
        "/api/auth/register",
        json={"email": "not-an-email", "password": "short", "shop_name": ""},
    )

    assert response.status_code == 422
    details = response.get_json()["error"]["details"]
    assert set(details) == {"email", "password", "shop_name"}


def test_login_and_me(client, register):
    register(email="owner@example.com", password=STRONG_PASSWORD)

    response = client.post(
        "/api/auth/login",
        json={"email": "owner@example.com", "password": STRONG_PASSWORD},
    )
    assert response.status_code == 200
    token = response.get_json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.get_json()["user"]["email"] == "owner@example.com"


def test_login_rejects_bad_credentials(client, register):
    register()

    response = client.post(
        "/api/auth/login",
        json={"email": "owner@example.com", "password": "wrong-password1!"},
    )
    assert response.status_code == 401
    assert response.get_json()["error"]["code"] == "invalid_credentials"
    assert response.get_json()["error"]["message"] == "L’adresse e-mail ou le mot de passe est incorrect."


def test_unknown_email_uses_same_generic_error(client, register):
    register(email="owner@example.com", password=STRONG_PASSWORD)

    unknown = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": STRONG_PASSWORD},
    )
    wrong = client.post(
        "/api/auth/login",
        json={"email": "owner@example.com", "password": "wrong-password1!"},
    )

    assert unknown.status_code == wrong.status_code == 401
    assert unknown.get_json()["error"] == wrong.get_json()["error"]


def test_failed_logins_are_logged_without_email_addresses(client, app, register):
    register(email="owner@example.com", password=STRONG_PASSWORD)
    client.post(
        "/api/auth/login",
        json={"email": "owner@example.com", "password": "wrong-password1!"},
    )

    with app.app_context():
        attempt = LoginAttempt.query.one()
        assert attempt.success is False
        assert attempt.reason == "invalid_credentials"
        assert "owner@example.com" not in attempt.email_hash
        assert len(attempt.email_hash) == 64
        assert LoginThrottle.query.one().failed_attempts == 1


def test_account_lockout_is_temporary_and_does_not_reveal_existence(
    client, app, register
):
    register(email="owner@example.com", password=STRONG_PASSWORD)
    app.config["MAX_FAILED_LOGIN_ATTEMPTS"] = 3

    for _ in range(3):
        response = client.post(
            "/api/auth/login",
            json={"email": "owner@example.com", "password": "wrong-password1!"},
        )
        assert response.status_code == 401

    locked = client.post(
        "/api/auth/login",
        json={"email": "owner@example.com", "password": STRONG_PASSWORD},
    )
    assert locked.status_code == 429
    assert locked.get_json()["error"]["code"] == "account_locked"
    assert locked.get_json()["error"]["details"]["retry_after_seconds"] > 0

    unknown_locked = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": STRONG_PASSWORD},
    )
    assert unknown_locked.status_code == 401

    with app.app_context():
        throttle = LoginThrottle.query.filter_by(
            identifier_hash=hash_identifier("owner@example.com")
        ).one()
        throttle.locked_until = throttle.locked_until - timedelta(minutes=20)
        db.session.commit()

    recovered = client.post(
        "/api/auth/login",
        json={"email": "owner@example.com", "password": STRONG_PASSWORD},
    )
    assert recovered.status_code == 200


def test_refresh_rotates_cookie_and_rejects_reuse(client, app, register):
    registered = register()
    old_cookie = registered["refresh_cookie"]
    assert old_cookie

    refreshed = client.post("/api/auth/refresh")
    assert refreshed.status_code == 200
    new_cookie = _refresh_cookie(refreshed)
    assert new_cookie and new_cookie != old_cookie
    new_token = refreshed.get_json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {new_token}"})
    assert me.status_code == 200

    with app.app_context():
        tokens = RefreshToken.query.order_by(RefreshToken.id.asc()).all()
        assert len(tokens) == 2
        assert tokens[0].revoked_at is not None
        assert tokens[1].revoked_at is None

    # Reusing the old token is treated as theft and revokes the family.
    reused = _refresh_with(app, old_cookie)
    assert reused.status_code == 401
    assert reused.get_json()["error"]["code"] == "invalid_refresh_token"

    family_revoked = _refresh_with(app, new_cookie)
    assert family_revoked.status_code == 401


def test_refresh_rejects_foreign_origin(client, register):
    register()

    blocked = client.post(
        "/api/auth/refresh", headers={"Origin": "https://evil.example"}
    )
    assert blocked.status_code == 403
    assert blocked.get_json()["error"]["code"] == "csrf_failed"

    # The legitimate cookie was not consumed by the blocked request.
    allowed = client.post(
        "/api/auth/refresh", headers={"Origin": "http://localhost:5173"}
    )
    assert allowed.status_code == 200
    assert _refresh_cookie(allowed)


def test_refresh_rejects_expired_cookie(client, app, register):
    register()

    with app.app_context():
        record = RefreshToken.query.one()
        record.expires_at = utcnow() - timedelta(seconds=1)
        db.session.commit()

    response = client.post("/api/auth/refresh")
    assert response.status_code == 401
    assert response.get_json()["error"]["code"] == "invalid_refresh_token"

    with app.app_context():
        assert RefreshToken.query.one().revoked_at is not None


def test_refresh_without_cookie_is_rejected(client):
    response = client.post("/api/auth/refresh")
    assert response.status_code == 401
    assert response.get_json()["error"]["code"] == "invalid_refresh_token"


def test_refresh_rejects_cross_site_fetch_metadata(client, register):
    register()

    response = client.post(
        "/api/auth/refresh", headers={"Sec-Fetch-Site": "cross-site"}
    )
    assert response.status_code == 403
    assert response.get_json()["error"]["code"] == "csrf_failed"


def test_logout_revokes_refresh_session_and_clears_cookie(client, app, register):
    register()
    login = client.post(
        "/api/auth/login",
        json={"email": "owner@example.com", "password": STRONG_PASSWORD},
    )
    cookie = _refresh_cookie(login)

    response = client.post("/api/auth/logout")
    assert response.status_code == 200
    assert response.get_json()["message"] == "Vous êtes déconnecté."
    assert "Max-Age=0" in " ".join(response.headers.getlist("Set-Cookie"))

    assert _refresh_with(app, cookie).status_code == 401


def test_expired_access_token_returns_token_expired(client, app, register):
    registered = register()

    with app.app_context():
        token = create_access_token(
            identity=str(registered["user"]["id"]),
            expires_delta=timedelta(seconds=-5),
        )

    response = client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 401
    assert response.get_json()["error"]["code"] == "token_expired"


def test_invalid_access_token_returns_invalid_token(client):
    response = client.get(
        "/api/auth/me", headers={"Authorization": "Bearer definitely-not-a-jwt"}
    )
    assert response.status_code == 401
    assert response.get_json()["error"]["code"] == "invalid_token"


def test_legacy_password_hash_is_upgraded_on_login(client, app):
    with app.app_context():
        user = User(
            email="legacy@example.com",
            shop_name="Legacy Shop",
            password_hash=generate_password_hash(STRONG_PASSWORD),
        )
        db.session.add(user)
        db.session.commit()
        assert not user.password_hash.startswith("$argon2")

    response = client.post(
        "/api/auth/login",
        json={"email": "legacy@example.com", "password": STRONG_PASSWORD},
    )
    assert response.status_code == 200

    with app.app_context():
        user = User.query.filter_by(email="legacy@example.com").one()
        assert user.password_hash.startswith("$argon2id$")


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("get", "/api/products"),
        ("post", "/api/products"),
        ("get", "/api/products/1"),
        ("patch", "/api/products/1"),
        ("delete", "/api/products/1"),
        ("patch", "/api/products/1/stock"),
        ("patch", "/api/products/1/availability"),
        ("get", "/api/products/categories"),
        ("get", "/api/dashboard"),
        ("get", "/api/auth/me"),
    ],
)
def test_protected_routes_require_token(client, method, path):
    response = getattr(client, method)(path)

    assert response.status_code == 401
    assert response.get_json()["error"]["code"] == "authorization_required"


def test_logout_without_cookie_is_idempotent(client):
    response = client.post("/api/auth/logout")
    assert response.status_code == 200
    assert response.get_json()["message"] == "Vous êtes déconnecté."
