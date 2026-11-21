"""Shared pytest fixtures for the ShopCatalog API."""

from __future__ import annotations

import io
from pathlib import Path

import pytest
from PIL import Image

from app import create_app
from app.extensions import db


@pytest.fixture()
def app(tmp_path: Path):
    application = create_app(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite://",
            "UPLOAD_FOLDER": str(tmp_path / "uploads"),
            "RATELIMIT_ENABLED": False,
            "SEED_DEMO": False,
            "JWT_SECRET_KEY": "test-jwt-secret-key-for-the-suite",
            "REFRESH_COOKIE_SECURE": False,
            "REFRESH_COOKIE_SAMESITE": "Lax",
            "ARGON2_TIME_COST": 1,
            "ARGON2_MEMORY_COST": 8192,
            "ARGON2_PARALLELISM": 1,
        }
    )
    with application.app_context():
        db.create_all()
    yield application
    with application.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def register(client):
    """Register a shop and return its auth headers plus user payload."""

    def register_shop(
        email: str = "owner@example.com",
        password: str = "StrongPass123!",
        shop_name: str = "Awa's Boutique",
    ):
        response = client.post(
            "/api/auth/register",
            json={"email": email, "password": password, "shop_name": shop_name},
        )
        assert response.status_code == 201, response.get_json()
        payload = response.get_json()
        refresh_cookie = next(
            (
                header.split(";", 1)[0].split("=", 1)[1]
                for header in response.headers.getlist("Set-Cookie")
                if header.startswith("shopcatalog_refresh=")
            ),
            None,
        )
        return {
            "headers": {"Authorization": f"Bearer {payload['access_token']}"},
            "user": payload["user"],
            "refresh_cookie": refresh_cookie,
        }

    return register_shop


@pytest.fixture()
def product_payload():
    return {
        "name": "Woven market basket",
        "description": "A sturdy handwoven basket.",
        "price": "7500",
        "stock": "8",
        "category": "Bags",
    }


@pytest.fixture()
def png_file():
    """Return a valid small PNG as an in-memory upload."""

    buffer = io.BytesIO()
    Image.new("RGB", (220, 180), (208, 148, 70)).save(buffer, format="PNG")
    buffer.seek(0)
    return buffer
