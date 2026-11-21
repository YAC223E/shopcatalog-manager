"""Timezone-aware datetime helpers."""

from __future__ import annotations

from datetime import datetime, timezone


def utcnow() -> datetime:
    """Return the current time as an aware UTC datetime."""

    return datetime.now(timezone.utc)


def ensure_utc(value: datetime) -> datetime:
    """Return an aware UTC datetime, even when SQLite dropped the timezone."""

    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def to_iso(value: datetime | None) -> str | None:
    """Serialize a datetime as ISO 8601, assuming UTC when it is naive.

    SQLite does not preserve timezone information, so values read back from
    the database can be naive even though they were written as UTC.
    """

    if value is None:
        return None
    return ensure_utc(value).isoformat()
