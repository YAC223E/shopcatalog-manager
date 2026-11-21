"""Development entry point.

Run ``python run.py`` for a ready-to-use local server. Tables and demo data
are created automatically when they do not exist.
"""

from __future__ import annotations

import os

from app import create_app
from app.extensions import db
from app.seed import seed_demo_data

app = create_app()

with app.app_context():
    db.create_all()
    if app.config["SEED_DEMO"]:
        seed_demo_data()


if __name__ == "__main__":
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "true").strip().lower() in {"1", "true", "yes"}
    app.run(host=host, port=port, debug=debug)
