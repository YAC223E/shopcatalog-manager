"""Application configuration.

All secrets and environment-specific values are read from environment
variables. Copy ``.env.example`` to ``.env`` for local development.
"""

from __future__ import annotations

import os
import secrets
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

# backend/app/config.py -> backend/
BASE_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BASE_DIR.parent

# Load backend/.env regardless of where the process was started from.
load_dotenv(BASE_DIR / ".env")


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, str(default)))
    except (TypeError, ValueError):
        return default


class Config:
    """Default (development-friendly) configuration."""

    ENVIRONMENT = os.getenv("APP_ENV", "development").strip().lower()

    # Secrets -----------------------------------------------------------------
    # No secret is hardcoded. Local development without a .env gets ephemeral
    # secrets, which means sessions do not survive a process restart. A
    # production app refuses to boot unless real environment secrets exist.
    SECRET_KEY = os.getenv("SECRET_KEY") or secrets.token_urlsafe(48)
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or secrets.token_urlsafe(48)
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        minutes=max(15, min(30, _env_int("JWT_ACCESS_TOKEN_MINUTES", 20)))
    )
    JWT_TOKEN_LOCATION = ["headers"]
    JWT_HEADER_TYPE = "Bearer"

    # Refresh sessions --------------------------------------------------------
    REFRESH_TOKEN_EXPIRES = timedelta(
        days=max(1, min(90, _env_int("REFRESH_TOKEN_DAYS", 14)))
    )
    REFRESH_COOKIE_NAME = "shopcatalog_refresh"
    REFRESH_COOKIE_PATH = "/api/auth"
    REFRESH_COOKIE_SECURE = _env_bool(
        "REFRESH_COOKIE_SECURE", ENVIRONMENT == "production"
    )
    REFRESH_COOKIE_SAMESITE = (
        os.getenv("REFRESH_COOKIE_SAMESITE", "Lax").strip().title() or "Lax"
    )
    REFRESH_COOKIE_DOMAIN = (
        os.getenv("REFRESH_COOKIE_DOMAIN", "").strip() or None
    )
    REFRESH_MAX_ACTIVE_SESSIONS = max(
        1, min(50, _env_int("REFRESH_MAX_ACTIVE_SESSIONS", 10))
    )

    # Password hashing --------------------------------------------------------
    ARGON2_TIME_COST = _env_int("ARGON2_TIME_COST", 3)
    ARGON2_MEMORY_COST = _env_int("ARGON2_MEMORY_COST", 65536)
    ARGON2_PARALLELISM = _env_int("ARGON2_PARALLELISM", 4)

    # Login protection --------------------------------------------------------
    MAX_FAILED_LOGIN_ATTEMPTS = max(
        3, _env_int("MAX_FAILED_LOGIN_ATTEMPTS", 5)
    )
    LOGIN_FAILURE_WINDOW_MINUTES = max(
        1, _env_int("LOGIN_FAILURE_WINDOW_MINUTES", 15)
    )
    ACCOUNT_LOCKOUT_MINUTES = max(1, _env_int("ACCOUNT_LOCKOUT_MINUTES", 15))

    # Database ----------------------------------------------------------------
    SQLALCHEMY_DATABASE_URI = (
        os.getenv("DATABASE_URL", "").strip()
        or f"sqlite:///{BASE_DIR / 'instance' / 'shopcatalog.db'}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    # Uploads -----------------------------------------------------------------
    UPLOAD_FOLDER = os.getenv("UPLOAD_FOLDER", "").strip() or str(
        BASE_DIR / "uploads"
    )
    MAX_IMAGE_BYTES = _env_int("MAX_IMAGE_MB", 5) * 1024 * 1024
    # A little headroom over the image limit so multipart fields fit too.
    MAX_CONTENT_LENGTH = MAX_IMAGE_BYTES + (1024 * 1024)

    # CORS --------------------------------------------------------------------
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173",
        ).split(",")
        if origin.strip()
    ]
    CORS_SUPPORTS_CREDENTIALS = True

    # Inventory ---------------------------------------------------------------
    LOW_STOCK_THRESHOLD = _env_int("LOW_STOCK_THRESHOLD", 5)

    # Rate limiting -----------------------------------------------------------
    RATELIMIT_ENABLED = _env_bool("RATELIMIT_ENABLED", True)
    RATELIMIT_STORAGE_URI = os.getenv("RATELIMIT_STORAGE_URI", "memory://")
    RATELIMIT_HEADERS_ENABLED = True

    # Demo data / frontend hosting -------------------------------------------
    SEED_DEMO = _env_bool("SEED_DEMO", True)
    SERVE_FRONTEND = _env_bool("SERVE_FRONTEND", False)
    FRONTEND_DIST = str(PROJECT_ROOT / "frontend" / "dist")


class TestConfig(Config):
    """Configuration used by the automated test suite."""

    TESTING = True
    ENVIRONMENT = "testing"
    SECRET_KEY = "test-secret-key"
    JWT_SECRET_KEY = "test-jwt-secret-key"
    SQLALCHEMY_DATABASE_URI = "sqlite://"
    RATELIMIT_ENABLED = False
    SEED_DEMO = False
    REFRESH_COOKIE_SECURE = False
    REFRESH_COOKIE_SAMESITE = "Lax"
    # Keep hashing fast in tests without weakening production defaults.
    ARGON2_TIME_COST = 1
    ARGON2_MEMORY_COST = 8192
    ARGON2_PARALLELISM = 1
