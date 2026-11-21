"""Password hashing with Argon2id and legacy-hash migration support."""

from __future__ import annotations

from functools import lru_cache

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from flask import current_app, has_app_context
from werkzeug.security import check_password_hash

ARGON2_PREFIX = "$argon2"
_DUMMY_PASSWORD = "shopcatalog-dummy-password"


@lru_cache(maxsize=4)
def _hasher(time_cost: int, memory_cost: int, parallelism: int) -> PasswordHasher:
    return PasswordHasher(
        time_cost=time_cost,
        memory_cost=memory_cost,
        parallelism=parallelism,
    )


@lru_cache(maxsize=4)
def _dummy_hash(time_cost: int, memory_cost: int, parallelism: int) -> str:
    """A real hash checked for unknown accounts to equalize login timing."""

    return _hasher(time_cost, memory_cost, parallelism).hash(_DUMMY_PASSWORD)


def _current_argon2_parameters() -> tuple[int, int, int]:
    if not has_app_context():
        return 3, 65536, 4
    config = current_app.config
    return (
        int(config["ARGON2_TIME_COST"]),
        int(config["ARGON2_MEMORY_COST"]),
        int(config["ARGON2_PARALLELISM"]),
    )


def _current_hasher() -> PasswordHasher:
    return _hasher(*_current_argon2_parameters())


def hash_password(password: str) -> str:
    """Return an Argon2id hash for a new or updated password."""

    return _current_hasher().hash(password)


def verify_password(stored_hash: str | None, password: str) -> tuple[bool, bool]:
    """Verify a password and report whether its stored hash should be upgraded.

    Existing Werkzeug ``scrypt`` hashes are accepted once so existing local
    accounts are not locked out. Successful legacy logins are transparently
    rehashed with Argon2id.
    """

    if not stored_hash:
        return False, False

    if stored_hash.startswith(ARGON2_PREFIX):
        try:
            valid = _current_hasher().verify(stored_hash, password)
        except (VerifyMismatchError, VerificationError, InvalidHashError):
            valid = False
        if not valid:
            return False, False
        return True, _current_hasher().check_needs_rehash(stored_hash)

    try:
        valid = check_password_hash(stored_hash, password)
    except (ValueError, TypeError):
        valid = False
    return bool(valid), bool(valid)


def burn_password_check(password: str) -> None:
    """Perform a real hash comparison to equalize unknown-account timing."""

    dummy_hash = _dummy_hash(*_current_argon2_parameters())
    try:
        _current_hasher().verify(dummy_hash, password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        pass


def password_needs_rehash(stored_hash: str | None) -> bool:
    if not stored_hash:
        return True
    if not stored_hash.startswith(ARGON2_PREFIX):
        return True
    try:
        return _current_hasher().check_needs_rehash(stored_hash)
    except (VerificationError, InvalidHashError):
        return True
