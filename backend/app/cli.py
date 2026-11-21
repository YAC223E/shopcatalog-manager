"""Flask CLI commands for database setup and demo data."""

from __future__ import annotations

import click
from flask import Flask

from .extensions import db
from .seed import DEMO_EMAIL, DEMO_PASSWORD, seed_demo_data


def register_cli(app: Flask) -> None:
    @app.cli.command("init-db")
    def init_db_command() -> None:
        """Create database tables."""

        db.create_all()
        click.echo("Les tables de la base de données sont prêtes.")

    @app.cli.command("seed-demo")
    @click.option(
        "--reset",
        is_flag=True,
        help="Remplace les produits de la boutique de démonstration par un jeu neuf.",
    )
    def seed_demo_command(reset: bool) -> None:
        """Ajoute la boutique et les produits de démonstration (rejouable sans risque)."""

        db.create_all()
        result = seed_demo_data(reset=reset)
        if result["created_products"]:
            click.echo(
                f"{result['created_products']} produits ajoutés pour {result['shop_name']}."
            )
        else:
            click.echo(
                "Les produits de démonstration existent déjà. Utilisez --reset pour les remplacer."
            )
        click.echo(f"Connectez-vous avec {DEMO_EMAIL} / {DEMO_PASSWORD}")
