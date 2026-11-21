"""Flask application factory."""

from __future__ import annotations

import os
import sqlite3
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from sqlalchemy import event, text
from sqlalchemy.engine import Engine
from werkzeug.exceptions import NotFound

from .api import auth_bp, dashboard_bp, products_bp, uploads_bp
from .cli import register_cli
from .config import Config
from .errors import error_response, register_error_handlers
from .extensions import cors, db, jwt, limiter


@event.listens_for(Engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record):
    """SQLite does not enforce foreign keys unless explicitly enabled."""

    if isinstance(dbapi_connection, sqlite3.Connection):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def create_app(config: dict | None = None) -> Flask:
    """Create and configure the Flask application.

    ``config`` is mainly used by tests to supply a temporary database and
    disable rate limiting.
    """

    app = Flask(__name__, instance_relative_config=True)
    app.config.from_object(Config)
    if config:
        app.config.update(config)

    _validate_production_config(app)

    Path(app.instance_path).mkdir(parents=True, exist_ok=True)
    Path(app.config["UPLOAD_FOLDER"]).mkdir(parents=True, exist_ok=True)
    Path(app.config["UPLOAD_FOLDER"], "products").mkdir(parents=True, exist_ok=True)
    Path(app.config["UPLOAD_FOLDER"], "seed").mkdir(parents=True, exist_ok=True)

    # Extensions --------------------------------------------------------------
    db.init_app(app)
    jwt.init_app(app)
    limiter.init_app(app)
    cors.init_app(
        app,
        resources={
            r"/api/*": {
                "origins": app.config["CORS_ORIGINS"],
                "methods": ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
                "allow_headers": ["Content-Type", "Authorization", "Accept"],
                "max_age": 600,
            }
        },
        supports_credentials=app.config["CORS_SUPPORTS_CREDENTIALS"],
    )

    register_error_handlers(app)
    _register_jwt_handlers(app)
    _register_security_headers(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(products_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(uploads_bp)

    register_cli(app)
    _register_health_check(app)
    _register_frontend(app)

    app.json.sort_keys = False
    return app


def _validate_production_config(app: Flask) -> None:
    """Fail fast on unsafe production defaults."""

    samesite = app.config["REFRESH_COOKIE_SAMESITE"]
    if samesite not in {"Lax", "Strict", "None"}:
        raise RuntimeError(
            "REFRESH_COOKIE_SAMESITE must be Lax, Strict or None."
        )
    if samesite == "None" and not app.config["REFRESH_COOKIE_SECURE"]:
        raise RuntimeError(
            "SameSite=None cookies require REFRESH_COOKIE_SECURE=true and HTTPS."
        )

    if app.config["ENVIRONMENT"] != "production":
        return

    # The development fallback generates an ephemeral secret. Production must
    # supply real, stable values so sessions survive restarts and workers.
    secret_key = os.getenv("SECRET_KEY", "").strip()
    jwt_secret_key = os.getenv("JWT_SECRET_KEY", "").strip()
    if not secret_key or secret_key.startswith("replace-this"):
        raise RuntimeError(
            "SECRET_KEY must be set to a strong random value in production."
        )
    if not jwt_secret_key or jwt_secret_key.startswith("replace-this"):
        raise RuntimeError(
            "JWT_SECRET_KEY must be set to a strong random value in production."
        )
    if len(secret_key) < 32:
        raise RuntimeError("SECRET_KEY must be at least 32 characters long.")
    if len(jwt_secret_key) < 32:
        raise RuntimeError("JWT_SECRET_KEY must be at least 32 characters long.")
    if secret_key == jwt_secret_key:
        raise RuntimeError("SECRET_KEY and JWT_SECRET_KEY must be different.")
    if not app.config["REFRESH_COOKIE_SECURE"]:
        raise RuntimeError(
            "REFRESH_COOKIE_SECURE must be true in production (serve over HTTPS)."
        )
    if os.getenv("FLASK_DEBUG", "").strip().lower() in {
        "1",
        "true",
        "yes",
        "on",
    }:
        raise RuntimeError("FLASK_DEBUG must be false in production.")
    if "*" in app.config["CORS_ORIGINS"]:
        raise RuntimeError(
            "Do not use a wildcard CORS origin in production. Set CORS_ORIGINS."
        )


def _register_jwt_handlers(app: Flask) -> None:
    @jwt.unauthorized_loader
    def missing_token(reason: str):
        return error_response(
            401, "Veuillez vous connecter pour continuer.", "authorization_required"
        )

    @jwt.invalid_token_loader
    def invalid_token(reason: str):
        return error_response(
            401, "Votre session n’est pas valide. Veuillez vous reconnecter.", "invalid_token"
        )

    @jwt.expired_token_loader
    def expired_token(_jwt_header, _jwt_payload):
        return error_response(
            401, "Votre session a expiré. Veuillez vous reconnecter.", "token_expired"
        )

    @jwt.revoked_token_loader
    def revoked_token(_jwt_header, _jwt_payload):
        return error_response(
            401, "Votre session n’est plus valide. Veuillez vous reconnecter.", "token_revoked"
        )

    @jwt.user_lookup_loader
    def load_user(_jwt_header, jwt_data):
        from .models import User

        try:
            return db.session.get(User, int(jwt_data["sub"]))
        except (KeyError, TypeError, ValueError):
            return None

    @jwt.user_lookup_error_loader
    def user_not_found(_jwt_header, _jwt_data):
        return error_response(
            401, "Votre compte est introuvable. Veuillez vous reconnecter.", "user_not_found"
        )


def _register_security_headers(app: Flask) -> None:
    @app.after_request
    def add_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault(
            "Referrer-Policy", "strict-origin-when-cross-origin"
        )
        response.headers.setdefault(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
        )
        response.headers.setdefault(
            "Cross-Origin-Opener-Policy", "same-origin"
        )
        response.headers.setdefault(
            "X-Permitted-Cross-Domain-Policies", "none"
        )
        # Modern browsers ignore this header; 0 disables flawed legacy filters.
        response.headers.setdefault("X-XSS-Protection", "0")
        if request.path.startswith("/api/"):
            response.headers.setdefault("Cache-Control", "no-store")
        if app.config["ENVIRONMENT"] == "production":
            response.headers.setdefault(
                "Strict-Transport-Security", "max-age=31536000; includeSubDomains"
            )
        if app.config["SERVE_FRONTEND"]:
            response.headers.setdefault(
                "Content-Security-Policy",
                "default-src 'self'; "
                "img-src 'self' data: blob:; "
                "font-src 'self' data:; "
                "style-src 'self' 'unsafe-inline'; "
                "script-src 'self'; "
                "connect-src 'self'; "
                "object-src 'none'; "
                "worker-src 'self' blob:; "
                "frame-ancestors 'none'; "
                "base-uri 'self'; "
                "form-action 'self'",
            )
        return response


def _register_health_check(app: Flask) -> None:
    @app.get("/api/health")
    def health():
        db.session.execute(text("SELECT 1"))
        return jsonify({"status": "ok"})


def _register_frontend(app: Flask) -> None:
    """Optionally serve the built React app from Flask.

    This keeps local development split (Vite proxies to Flask) while allowing a
    single-process production deployment after ``npm run build``.
    """

    dist = Path(app.config["FRONTEND_DIST"])
    if not app.config["SERVE_FRONTEND"]:
        return
    if not dist.is_dir():
        app.logger.warning(
            "SERVE_FRONTEND is enabled but %s does not exist. Run npm run build.",
            dist,
        )
        return

    @app.get("/", defaults={"path": ""})
    @app.get("/<path:path>")
    def serve_frontend(path: str):
        if path.startswith(("api/", "uploads/")):
            raise NotFound()
        candidate = dist / path
        if path and candidate.is_file():
            return send_from_directory(dist, path)
        return send_from_directory(dist, "index.html")
