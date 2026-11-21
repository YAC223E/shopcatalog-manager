"""API blueprints."""

from .auth import bp as auth_bp
from .dashboard import bp as dashboard_bp
from .products import bp as products_bp
from .uploads import bp as uploads_bp

__all__ = ["auth_bp", "dashboard_bp", "products_bp", "uploads_bp"]
