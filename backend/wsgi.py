"""Production WSGI entry point.

Initialise tables once before starting workers:

    flask --app wsgi.py init-db
    flask --app wsgi.py seed-demo   # optional demo data

Then run, for example:

    gunicorn --workers 2 --bind 0.0.0.0:5000 wsgi:app
"""

from app import create_app

app = create_app()
