"""Serve product images from the local uploads folder."""

from __future__ import annotations

from pathlib import Path

from flask import Blueprint, current_app, send_from_directory

bp = Blueprint("uploads", __name__)


@bp.get("/uploads/<path:filename>")
def serve_upload(filename: str):
    upload_folder = Path(current_app.config["UPLOAD_FOLDER"])
    response = send_from_directory(upload_folder, filename, conditional=True)
    # Filenames are unique; safe to cache for a week.
    response.headers["Cache-Control"] = "public, max-age=604800, immutable"
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response
