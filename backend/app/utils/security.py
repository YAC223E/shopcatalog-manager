"""Small security helpers shared by cookie-based auth endpoints."""

from __future__ import annotations

import hashlib
import hmac
from urllib.parse import urlsplit

from flask import current_app, request

from ..errors import ApiError


def hash_identifier(value: str) -> str:
    """Key login throttles and audit rows by a non-reversible identifier.

    A plain SHA-256 digest of an email can be reversed with a wordlist, so an
    HMAC keyed with the app secret is used instead. The value is stable for a
    deployment while never storing the address itself.
    """

    secret = str(current_app.config["SECRET_KEY"]).encode("utf-8")
    message = f"login-identifier:{value.strip().lower()}".encode("utf-8")
    return hmac.new(secret, message, hashlib.sha256).hexdigest()


def request_ip() -> str | None:
    """Return the direct client IP, clamped to the database column size.

    ``ProxyFix`` can be enabled at the WSGI layer when the app runs behind a
    trusted reverse proxy. Forwarded headers are deliberately not trusted by
    default because clients can spoof them.
    """

    return (request.remote_addr or "")[:45] or None


def request_user_agent() -> str | None:
    return (request.headers.get("User-Agent") or "")[:255] or None


def _normalize_origin(value: str) -> str | None:
    """Normalize an origin/URL to scheme://host[:port] for comparison."""

    candidate = value.strip()
    if not candidate or candidate == "null":
        return None
    if "://" not in candidate:
        return None
    parts = urlsplit(candidate)
    if not parts.scheme or not parts.hostname:
        return None
    scheme = parts.scheme.lower()
    host = parts.hostname.lower()
    if ":" in host and not host.startswith("["):
        host = f"[{host}]"
    port = parts.port
    if port and not (
        (scheme == "http" and port == 80)
        or (scheme == "https" and port == 443)
    ):
        host = f"{host}:{port}"
    return f"{scheme}://{host}"


def _allowed_origins() -> set[str]:
    origins = {
        normalized
        for normalized in (
            _normalize_origin(str(origin))
            for origin in current_app.config.get("CORS_ORIGINS", [])
        )
        if normalized
    }
    request_origin = _normalize_origin(
        f"{request.scheme}://{request.host}"
    )
    if request_origin:
        origins.add(request_origin)
    return origins


def _deny_cookie_request() -> ApiError:
    return ApiError(
        403,
        "Cette requête a été bloquée pour des raisons de sécurité.",
        "csrf_failed",
    )


def enforce_cookie_origin() -> None:
    """Reject cookie-authenticated auth requests from foreign origins.

    Refresh and logout are POST endpoints authenticated by an HttpOnly cookie,
    so they are the CSRF-sensitive part of the API. Modern browsers attach
    ``Origin`` to cross-origin POSTs and ``Sec-Fetch-Site`` to every request.
    Non-browser clients (which cannot be tricked into sending a victim's
    cookie) may omit both headers.
    """

    fetch_site = (request.headers.get("Sec-Fetch-Site") or "").strip().lower()
    origin = request.headers.get("Origin")
    referer = request.headers.get("Referer")

    if fetch_site == "cross-site":
        raise _deny_cookie_request()

    if origin:
        normalized = _normalize_origin(origin)
        if normalized is None or normalized not in _allowed_origins():
            raise _deny_cookie_request()
        return

    # No Origin: fall back to Referer when a browser supplied one.
    if referer:
        normalized = _normalize_origin(referer)
        if normalized is None or normalized not in _allowed_origins():
            raise _deny_cookie_request()
        return

    # Same-site requests without an Origin are still a possible CSRF vector
    # (for example a sibling subdomain). Reject them; allow same-origin and
    # header-less non-browser clients.
    if fetch_site == "same-site":
        raise _deny_cookie_request()
