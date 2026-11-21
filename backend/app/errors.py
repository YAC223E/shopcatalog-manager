"""Consistent JSON error handling for the API."""

from __future__ import annotations

import logging

from flask import Flask, jsonify
from sqlalchemy.exc import SQLAlchemyError
from werkzeug.exceptions import HTTPException

logger = logging.getLogger(__name__)


class ApiError(Exception):
    """An error that should be returned to the client as JSON."""

    def __init__(
        self,
        status_code: int,
        message: str,
        code: str = "error",
        details: dict | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.message = message
        self.code = code
        self.details = details


class ValidationError(ApiError):
    """A client error caused by invalid input."""

    def __init__(
        self,
        message: str = "Veuillez vérifier les champs signalés.",
        details: dict | None = None,
    ) -> None:
        super().__init__(422, message, "validation_error", details)


def error_response(
    status_code: int,
    message: str,
    code: str = "error",
    details: dict | None = None,
):
    payload: dict = {"error": {"code": code, "message": message}}
    if details:
        payload["error"]["details"] = details
    return jsonify(payload), status_code


def register_error_handlers(app: Flask) -> None:
    """Attach JSON error handlers to the Flask application."""

    @app.errorhandler(ApiError)
    def handle_api_error(error: ApiError):
        return error_response(
            error.status_code, error.message, error.code, error.details
        )

    @app.errorhandler(HTTPException)
    def handle_http_error(error: HTTPException):
        messages = {
            400: "La requête n’a pas pu être comprise.",
            401: "Vous devez être connecté pour continuer.",
            403: "Vous n’avez pas l’autorisation de faire cela.",
            404: "La page demandée est introuvable.",
            405: "Cette action n’est pas autorisée ici.",
            413: "Le fichier envoyé est trop volumineux.",
            415: "Ce format de requête n’est pas pris en charge.",
            429: "Trop de tentatives. Patientez un instant, puis réessayez.",
        }
        message = messages.get(error.code or 500, error.description)
        code = (error.name or "http_error").lower().replace(" ", "_")
        return error_response(error.code or 500, message, code)

    @app.errorhandler(SQLAlchemyError)
    def handle_database_error(error: SQLAlchemyError):
        from .extensions import db

        db.session.rollback()
        logger.exception("Database error", exc_info=error)
        return error_response(
            500, "Une erreur est survenue de notre côté. Veuillez réessayer.", "database_error"
        )

    @app.errorhandler(Exception)
    def handle_unexpected_error(error: Exception):
        from .extensions import db

        db.session.rollback()
        logger.exception("Unhandled error", exc_info=error)
        return error_response(
            500, "Une erreur est survenue de notre côté. Veuillez réessayer.", "server_error"
        )
