"""Demo shop and product seed data.

Running the seed is idempotent: it creates the demo account once and only
adds products when the account has none. ``reset=True`` replaces the demo
shop's catalog with a clean set.
"""

from __future__ import annotations

import logging
import os
import shutil
from datetime import timedelta
from pathlib import Path

from .extensions import db
from .models import Product, User
from .services.image_service import delete_product_image
from .utils.time import utcnow

logger = logging.getLogger(__name__)

DEMO_EMAIL = os.getenv("DEMO_EMAIL", "awa@shopcatalog.demo")
DEMO_PASSWORD = os.getenv("DEMO_PASSWORD", "AwaShop2026!")
DEMO_SHOP_NAME = os.getenv("DEMO_SHOP_NAME", "Awa's Boutique")

BACKEND_DIR = Path(__file__).resolve().parent.parent
SEED_ASSET_DIR = BACKEND_DIR / "seed_assets"

# A small, realistic catalog for a Dakar lifestyle shop.
DEMO_PRODUCTS = [
    {
        "name": "Sac cabas tissé de Thiès",
        "description": (
            "Un grand cabas tissé à la main, ocre et indigo, avec des anses "
            "en cuir souple. Réalisé par une coopérative de tisserandes à Thiès."
        ),
        "price": "18500.00",
        "stock": 14,
        "category": "Sacs",
        "image": "woven-tote.webp",
        "is_available": True,
        "age_days": 0,
    },
    {
        "name": "Sandales en cuir Ndar",
        "description": (
            "Sandales en cuir cousues main, avec une semelle rembourrée. Elles "
            "s’assouplissent joliment au fil des jours et durent des années."
        ),
        "price": "24500.00",
        "stock": 0,
        "category": "Chaussures",
        "image": "leather-sandals.webp",
        "is_available": True,
        "age_days": 1,
    },
    {
        "name": "Tissu wax Ankara — 5,5 m",
        "description": (
            "Un coton wax aux motifs éclatants, vendu en pièce de 5,5 mètres. "
            "Parfait pour la couture, un cadeau ou une tenue de fête."
        ),
        "price": "12000.00",
        "stock": 30,
        "category": "Tissus",
        "image": "ankara-fabric.webp",
        "is_available": True,
        "age_days": 2,
    },
    {
        "name": "Écouteurs sans fil Palm Buds",
        "description": (
            "Des écouteurs Bluetooth compacts, avec un boîtier de charge et "
            "jusqu’à 20 heures d’écoute. Remplacés pendant un an."
        ),
        "price": "32000.00",
        "stock": 3,
        "category": "Électronique",
        "image": "wireless-earbuds.webp",
        "is_available": True,
        "age_days": 5,
    },
    {
        "name": "Beurre de karité brut — 250 ml",
        "description": (
            "Un beurre de karité non raffiné du nord du Ghana. Riche, doux et "
            "sans parfum, pour prendre soin de la peau et des cheveux."
        ),
        "price": "5500.00",
        "stock": 0,
        "category": "Beauté",
        "image": "shea-butter.webp",
        "is_available": True,
        "age_days": 9,
    },
    {
        "name": "Mélange d’épices suya — 200 g",
        "description": (
            "Un mélange parfumé d’arachides grillées, de gingembre, de piment "
            "et d’épices. À frotter sur la viande ou les légumes avant cuisson."
        ),
        "price": "3500.00",
        "stock": 42,
        "category": "Alimentation & Épices",
        "image": "suya-spice.webp",
        "is_available": True,
        "age_days": 14,
    },
]


def _copy_seed_images() -> None:
    """Copy packaged demo images into the uploads folder when missing."""

    from flask import current_app

    target_dir = Path(current_app.config["UPLOAD_FOLDER"]) / "seed"
    target_dir.mkdir(parents=True, exist_ok=True)
    for product in DEMO_PRODUCTS:
        source = SEED_ASSET_DIR / product["image"]
        target = target_dir / product["image"]
        if source.is_file() and not target.exists():
            try:
                shutil.copyfile(source, target)
            except OSError:
                logger.warning("Could not copy demo image %s", source, exc_info=True)


def seed_demo_data(reset: bool = False) -> dict:
    """Seed the demo shop.

    Must be called inside a Flask application context with tables created.
    """

    _copy_seed_images()

    user = User.query.filter_by(email=DEMO_EMAIL.lower()).first()
    created_user = False
    if user is None:
        user = User(
            email=DEMO_EMAIL.lower(),
            shop_name=DEMO_SHOP_NAME,
            created_at=utcnow() - timedelta(days=45),
        )
        user.set_password(DEMO_PASSWORD)
        db.session.add(user)
        db.session.commit()
        created_user = True

    if reset:
        for product in list(user.products):
            image_url = product.image_url
            db.session.delete(product)
            delete_product_image(image_url)
        db.session.commit()
    elif user.products:
        return {
            "created_user": created_user,
            "created_products": 0,
            "shop_name": user.shop_name,
        }

    now = utcnow()
    for item in DEMO_PRODUCTS:
        seed_target = Path("seed") / item["image"]
        db.session.add(
            Product(
                user_id=user.id,
                name=item["name"],
                description=item["description"],
                price=item["price"],
                stock=item["stock"],
                category=item["category"],
                image_url=f"/uploads/{seed_target.as_posix()}",
                is_available=item["is_available"],
                created_at=now - timedelta(days=item["age_days"]),
                updated_at=now - timedelta(days=item["age_days"]),
            )
        )
    db.session.commit()

    return {
        "created_user": created_user,
        "created_products": len(DEMO_PRODUCTS),
        "shop_name": user.shop_name,
    }
