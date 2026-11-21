"""Safe product image handling.

Uploaded files are validated by both extension and actual image content,
re-encoded to WebP to strip metadata, and stored under a random filename.
"""

from __future__ import annotations

import logging
import uuid
from pathlib import Path

from flask import current_app
from PIL import Image, ImageOps, UnidentifiedImageError
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename

from ..errors import ValidationError

logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
MAX_IMAGE_SIDE = 1600

# Refuse decompression-bomb sized images even if the encoded file is small.
Image.MAX_IMAGE_PIXELS = 30_000_000


def _image_error(message: str) -> ValidationError:
    return ValidationError(
        "Veuillez vérifier les champs signalés.", {"image": message}
    )


def save_product_image(file: FileStorage | None) -> str | None:
    """Validate and persist an uploaded product image.

    Returns the public URL path (``/uploads/products/...``) or ``None`` when
    no file was supplied.
    """

    if file is None or not file.filename:
        return None

    filename = secure_filename(file.filename)
    extension = Path(filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise _image_error("Choisissez une image JPG, PNG ou WebP.")

    # Determine size before Pillow touches the bytes.
    try:
        file.stream.seek(0, 2)
        size = file.stream.tell()
        file.stream.seek(0)
    except (AttributeError, OSError):
        size = 0

    max_bytes = current_app.config["MAX_IMAGE_BYTES"]
    if size <= 0:
        raise _image_error("L’image choisie est vide.")
    if size > max_bytes:
        limit_mb = max_bytes // (1024 * 1024)
        raise _image_error(f"L’image est trop volumineuse. Utilisez une image de moins de {limit_mb} Mo.")

    try:
        with Image.open(file.stream) as probe:
            probe.verify()
        file.stream.seek(0)

        with Image.open(file.stream) as source:
            if source.format not in ALLOWED_FORMATS:
                raise _image_error("Choisissez une image JPG, PNG ou WebP.")

            image = ImageOps.exif_transpose(source)
            image.thumbnail((MAX_IMAGE_SIDE, MAX_IMAGE_SIDE), Image.Resampling.LANCZOS)

            # WebP handles transparency; flatten everything else to RGB.
            if image.mode in {"RGBA", "LA"} or (
                image.mode == "P" and "transparency" in image.info
            ):
                image = image.convert("RGBA")
            else:
                image = image.convert("RGB")

            product_dir = Path(current_app.config["UPLOAD_FOLDER"]) / "products"
            product_dir.mkdir(parents=True, exist_ok=True)
            stored_name = f"{uuid.uuid4().hex}.webp"
            target = product_dir / stored_name
            image.save(target, "WEBP", quality=84, method=6)
    except ValidationError:
        raise
    except (UnidentifiedImageError, OSError):
        raise _image_error("Ce fichier ne semble pas être une image valide.") from None
    except Image.DecompressionBombError:
        raise _image_error("Cette image est trop volumineuse pour être traitée.") from None

    return f"/uploads/products/{stored_name}"


def delete_product_image(image_url: str | None) -> None:
    """Delete an uploaded product image if it belongs to the uploads folder.

    Seed images (``/uploads/seed/``) are intentionally left in place so the
    demo catalog can be reseeded at any time. Deletion failures are logged but
    never fail the surrounding request.
    """

    if not image_url or not image_url.startswith("/uploads/products/"):
        return

    upload_root = Path(current_app.config["UPLOAD_FOLDER"]).resolve()
    product_root = (upload_root / "products").resolve()
    target = (product_root / Path(image_url).name).resolve()

    if target.parent != product_root:
        logger.warning("Refused to delete an image outside the uploads folder: %s", target)
        return

    try:
        target.unlink(missing_ok=True)
    except OSError:
        logger.warning("Could not delete product image %s", target, exc_info=True)
