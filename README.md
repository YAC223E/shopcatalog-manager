# ShopCatalog Manager

A mobile-first inventory manager for small shops. ShopCatalog gives an owner one calm place to track products, prices and stock, with a dashboard that highlights what needs attention and product tools designed for quick updates after a sale.

The V1 interface is owner-only and protected by short-lived JWT access tokens backed by rotating refresh sessions. The data model and serializers are deliberately catalog-friendly, so a V2 public storefront and WhatsApp ordering flow can be added without reworking the inventory core.

## What's included

- Email/password registration and sign-in with Argon2id password hashing (legacy hashes are upgraded on the next successful login).
- Short-lived JWT access tokens (20 minutes by default, clamped to 15–30) plus opaque refresh tokens stored in an HttpOnly cookie.
- Refresh-token rotation, reuse detection, server-side revocation and a cap on concurrent sessions.
- Login and registration rate limits, temporary per-identifier lockout after repeated failures, and privacy-conscious failed-login auditing.
- Protected app routes, automatic access-token refresh, session-expiry handling and sign-out.
- Image upload with file-type, file-content and size validation. Images are re-encoded to WebP and stored locally.
- Search across product name, description and category.
- One-tap **Copier pour WhatsApp** on each product, producing a clean priced message with stock status and description. Copying also works over plain HTTP on a phone via a clipboard fallback.
- Category filter, stock-status filter and six sort orders.
- Server-side pagination, 12 products per page.
- One-tap stock increase/decrease for recording a sale or a restock, plus direct stock setting in the product form.
- Manual availability toggle ("Mark out of stock" / "Mark available").
- Dashboard with inventory totals, inventory value, low-stock attention list and recent products.
- Responsive dark UI with a desktop sidebar, mobile top bar and bottom navigation.
- A seeded demo shop with six products and copied images, ready to explore on first launch.
- Flask CLI commands for database setup and repeatable demo data.
- Optional single-process production mode where Flask serves the built React app.
- Security headers, strict CORS, origin checks for cookie-based auth, sanitized inputs and production configuration validation.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, TanStack Query 5, Tailwind CSS 4, Lucide icons |
| Backend | Python, Flask 3, Flask-SQLAlchemy, Flask-JWT-Extended, Flask-CORS, Flask-Limiter, Argon2id, Pillow |
| Database | SQLite via SQLAlchemy (PostgreSQL-ready connection string) |
| Styling | Bricolage Grotesque + Manrope variable fonts, local font packages |

## Project structure

```text
.
├── backend/
│   ├── app/
│   │   ├── api/              # auth, products, dashboard and upload routes
│   │   ├── models/           # User and Product models
│   │   ├── services/         # passwords, sessions, login guard, image handling
│   │   ├── utils/            # auth, validators, origin checks and date helpers
│   │   ├── __init__.py       # application factory and security setup
│   │   ├── cli.py            # init-db and seed-demo commands
│   │   ├── config.py         # environment-driven configuration
│   │   └── seed.py           # demo shop and sample catalog
│   ├── seed_assets/          # source artwork copied into uploads/seed
│   ├── tests/                # pytest API suite
│   ├── uploads/              # local product images (runtime content ignored)
│   ├── instance/             # SQLite database (ignored)
│   ├── .env.example
│   ├── requirements.txt
│   ├── run.py                # development entry point
│   └── wsgi.py               # production WSGI entry point
├── frontend/
│   ├── src/
│   │   ├── api/              # fetch client and API wrappers
│   │   ├── auth/             # auth context, guards and session helpers
│   │   ├── components/       # layout, dashboard, product and UI components
│   │   ├── hooks/            # inventory mutations, debounce, page title
│   │   ├── lib/              # formatting, metadata, in-memory session, password policy
│   │   ├── pages/            # auth, dashboard, products and 404 screens
│   │   ├── App.jsx
│   │   └── index.css         # Tailwind theme, fonts and dialog motion
│   ├── .env.example
│   ├── vite.config.js
│   └── package.json
└── README.md
```

## Quick start

### Prerequisites

- Python 3.11 or newer (tested with the version in this workspace)
- Node.js `^20.19.0` or `>=22.12.0` (Vite 8 requirement)
- npm 10 or newer

### 1. Start the backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env
```

Open `backend/.env` and replace `SECRET_KEY`, `JWT_SECRET_KEY` and the demo password if desired. Generate strong secrets with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Then start the development server:

```bash
python run.py
```

The server runs at **http://127.0.0.1:5000**. On first launch it creates the SQLite database, tables, demo account and sample catalog automatically.

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**. Vite proxies `/api` and `/uploads` to the backend at `http://127.0.0.1:5000`.

`frontend/.env.local` is optional for local development. Copy `frontend/.env.example` only if you need to override the defaults.

### Demo account

```text
Email:    awa@shopcatalog.demo
Password: AwaShop2026!
Shop:     Awa's Boutique
```

The theme greeting and dashboard use the signed-in owner's shop name. Currency is displayed as FCFA; prices are stored as plain numeric values.

## Commands

### Backend (`cd backend`, with the virtual environment active)

| Command | Purpose |
| --- | --- |
| `python run.py` | Development server with auto-created tables and seed data |
| `flask --app run.py init-db` | Create missing database tables |
| `flask --app run.py seed-demo` | Add demo data if the demo shop has no products |
| `flask --app run.py seed-demo --reset` | Replace the demo shop's products with the original six |
| `.venv/bin/pytest` | Run the API test suite |
| `gunicorn --workers 2 --bind 0.0.0.0:5000 wsgi:app` | Example production server |

On Windows, activate the environment first and use `flask` or `pytest` directly, or use `.venv\Scripts\python.exe -m pytest`.

### Frontend (`cd frontend`)

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite development server |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Preview the production build on port 4173 |
| `npm run lint` | ESLint |
| `npm run lint && npm run build` | Recommended pre-deploy check |

## Configuration

### Backend environment (`backend/.env`)

| Variable | Default | Notes |
| --- | --- | --- |
| `APP_ENV` | `development` | Set to `production` to enable strict secret validation, secure cookies and HSTS. |
| `SECRET_KEY` | ephemeral development value | Required in production; at least 32 random characters. |
| `JWT_SECRET_KEY` | ephemeral development value | Required in production; at least 32 characters and different from `SECRET_KEY`. |
| `JWT_ACCESS_TOKEN_MINUTES` | `20` | Access-token lifetime, clamped to 15–30 minutes. |
| `REFRESH_TOKEN_DAYS` | `14` | Refresh-session lifetime, clamped to 1–90 days. |
| `REFRESH_COOKIE_SECURE` | `true` in production | Must stay `true` in production; the refresh cookie is HTTPS-only. |
| `REFRESH_COOKIE_SAMESITE` | `Lax` | `Lax`, `Strict` or `None`. `None` requires a secure cookie. |
| `REFRESH_COOKIE_DOMAIN` | unset | Optional cookie domain for subdomain deployments. |
| `REFRESH_MAX_ACTIVE_SESSIONS` | `10` | Oldest sessions are revoked when this cap is exceeded. |
| `MAX_FAILED_LOGIN_ATTEMPTS` | `5` | Failed attempts before a temporary lockout. |
| `LOGIN_FAILURE_WINDOW_MINUTES` | `15` | Failure-counter reset window. |
| `ACCOUNT_LOCKOUT_MINUTES` | `15` | Lockout duration after the threshold is reached. |
| `ARGON2_TIME_COST` | `3` | Argon2id iterations. Raise cautiously; every login pays this cost. |
| `ARGON2_MEMORY_COST` | `65536` | Argon2id memory in KiB (64 MiB by default). |
| `ARGON2_PARALLELISM` | `4` | Argon2id lanes. |
| `DATABASE_URL` | `sqlite:///backend/instance/shopcatalog.db` | Any SQLAlchemy database URL. |
| `UPLOAD_FOLDER` | `backend/uploads` | Use a persistent volume in production. |
| `MAX_IMAGE_MB` | `5` | Maximum accepted image size. |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated frontend origins. Wildcards are rejected in production. |
| `LOW_STOCK_THRESHOLD` | `5` | Stock at or below this number is shown as low stock. |
| `RATELIMIT_ENABLED` | `true` | Rate-limit registration and login. |
| `RATELIMIT_STORAGE_URI` | `memory://` | Use Redis or another shared backend with multiple workers. |
| `SEED_DEMO` | `true` | `run.py` seeds demo data on startup when enabled. |
| `SERVE_FRONTEND` | `false` | Serve `frontend/dist` from Flask. |
| `DEMO_EMAIL` | `awa@shopcatalog.demo` | Demo account email. |
| `DEMO_PASSWORD` | `AwaShop2026!` | Demo account password. Change outside local demos. |
| `DEMO_SHOP_NAME` | `Awa's Boutique` | Demo shop name. |
| `HOST` | `0.0.0.0` | Development server binding. |
| `PORT` | `5000` | Development server port. |
| `FLASK_DEBUG` | `true` | Development debug mode. Must be `false` when `APP_ENV=production`. |

`run.py` creates tables and seeds demo data. A production WSGI entry point does **not** create tables on startup; initialize explicitly:

```bash
cd backend
flask --app wsgi.py init-db
flask --app wsgi.py seed-demo        # optional demo content
```

### Frontend environment (`frontend/.env.local`)

| Variable | Default | Notes |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | API base URL. Absolute URLs are supported. |
| `VITE_PROXY_TARGET` | `http://127.0.0.1:5000` | Backend target for Vite's dev proxy. |
| `VITE_CURRENCY` | `FCFA` | Currency suffix shown in the UI. |
| `VITE_LOCALE` | `fr-FR` | Locale used for dates and number formatting. French is the only interface language. |

If the API is hosted on another origin, set `VITE_API_URL` to that absolute URL and add the frontend origin to `CORS_ORIGINS`. Uploaded image URLs resolve against the API origin automatically.

## API overview

All product and dashboard endpoints require `Authorization: Bearer <access-token>`. All product data is scoped to the authenticated owner.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account; returns an access token and sets the refresh cookie. |
| `POST` | `/api/auth/login` | Sign in; returns an access token and sets the refresh cookie. |
| `POST` | `/api/auth/refresh` | Rotate the refresh cookie and return a new access token. |
| `GET` | `/api/auth/me` | Current profile. Requires a valid access token. |
| `POST` | `/api/auth/logout` | Revoke the refresh-session family and clear its cookie. |
| `GET` | `/api/dashboard` | Stats, recent products and low-stock attention list. |
| `GET` | `/api/products` | Paged, searchable and filterable product list. |
| `POST` | `/api/products` | Create a product using `multipart/form-data`. |
| `GET` | `/api/products/<id>` | Fetch one product. |
| `PATCH` | `/api/products/<id>` | Partially update a product using `multipart/form-data`. |
| `DELETE` | `/api/products/<id>` | Delete a product and its uploaded image. |
| `PATCH` | `/api/products/<id>/stock` | Set stock (`{"stock": 8}`) or adjust it (`{"delta": -1}`). |
| `PATCH` | `/api/products/<id>/availability` | Set `{"is_available": false}`. |
| `GET` | `/api/products/categories` | Categories and product counts. |
| `GET` | `/api/health` | Database and service health check. |
| `GET` | `/uploads/<path>` | Serve a product image. |

### Authentication and security behaviour

**Tokens and sessions**

- Access tokens are JWTs with a 20-minute lifetime by default, clamped to 15–30 minutes. They are held only in frontend memory and sent in the `Authorization` header, never in `localStorage`.
- Refresh tokens are opaque random values with a 14-day lifetime by default. Only a SHA-256 digest is stored in the database, and the raw value lives in an `HttpOnly` cookie scoped to `/api/auth`. The cookie is `Secure` in production and `SameSite=Lax` by default.
- Every refresh rotates the token. Presenting an already-used token is treated as possible theft and revokes the whole token family.
- Logout revokes the current family server-side and clears the cookie. Access tokens are stateless, so an already-issued one remains valid until its short expiry (20 minutes by default); it cannot be refreshed after logout. Expired or invalid access tokens return `401` with `token_expired` or `invalid_token`; an invalid refresh cookie returns `401 invalid_refresh_token`.
- The frontend refreshes automatically once when a protected request returns `401`, deduplicates concurrent refreshes, and falls back to the login page when the refresh cookie is no longer valid.
- Password reset is intentionally not implemented. There is no email delivery path configured, and an insecure reset flow is worse than none.

**Passwords**

- Passwords are hashed with Argon2id using per-hash salts. Plain-text passwords are never stored or logged.
- The backend enforces at least 8 characters with a letter, a number and a symbol (maximum 128). The registration screen mirrors the same policy with a live strength meter, but the server remains authoritative.
- Existing Werkzeug hashes from earlier versions are accepted once and transparently rehashed with Argon2id after a successful login.

**Brute force and account lockout**

- Flask-Limiter applies per-client limits: registration `5/hour`, login `10/minute` and `60/hour`, refresh `60/minute`, logout `30/minute`.
- Five failed logins within 15 minutes lock that identifier for 15 minutes. The counter is keyed by an HMAC of the submitted email, so unknown and real accounts behave the same and the response does not reveal whether an account exists.
- Successful, failed and lockout-rejected attempts are recorded in `login_attempts` with an HMAC email identifier, user id where known, IP address and user agent. Server logs also use only a short identifier-hash prefix.
- Credential errors always return the same generic `Email or password is incorrect.` message.

**CSRF, CORS, XSS and SQL injection**

- API actions authenticate with a bearer token in a header, which is not attached automatically by browsers, so they are not CSRF-sensitive. The two cookie-based endpoints (`refresh` and `logout`) validate `Origin`, `Referer` and `Sec-Fetch-Site` against `CORS_ORIGINS` and reject foreign origins with `403 csrf_failed`. `SameSite` adds a second layer.
- CORS is restricted to the explicit `CORS_ORIGINS` allowlist and supports credentials for the refresh cookie. Production refuses wildcard origins.
- React renders all stored text as escaped text; the app does not use `dangerouslySetInnerHTML`, `innerHTML` or `eval`. The backend strips control characters and normalizes whitespace before storing input, then validates length and shape.
- All database access uses SQLAlchemy ORM queries and bound parameters. There are no raw SQL strings built from user input. Product search escapes `%` and `_` before using `LIKE`.
- Responses include `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `X-Permitted-Cross-Domain-Policies` and `X-XSS-Protection: 0`. API responses are `Cache-Control: no-store`. Production adds HSTS, and the built frontend also gets a restrictive CSP.
- Production startup fails fast if secrets are missing, shorter than 32 characters, identical, or if the refresh cookie would not be secure.

Product list query parameters:

- `q` — name, description and category search.
- `category` — exact category name, or `all`.
- `stock` — `all`, `in_stock`, `low_stock` or `out_of_stock`.
- `sort` — `newest`, `oldest`, `name_asc`, `name_desc`, `price_asc`, `price_desc`, `stock_asc` or `stock_desc`.
- `page` — page number; defaults to 1.
- `per_page` — page size; defaults to 12, capped at 60.

Stock is never allowed below zero. A relative adjustment that would cross zero returns a validation error instead of silently clamping.

### Stock status rules

A product has one derived status:

| Status | Condition |
| --- | --- |
| `out_of_stock` | `is_available` is false **or** stock is 0 |
| `low_stock` | Available, stock > 0, stock ≤ `LOW_STOCK_THRESHOLD` |
| `in_stock` | Available, stock > `LOW_STOCK_THRESHOLD` |

`is_available` is a manual listing flag. It is not an order or sales-record system.

### Image upload rules

- Accepted input: JPEG, PNG or WebP.
- Maximum size: 5 MB by default (`MAX_IMAGE_MB`).
- The extension must match the image content; Pillow verifies the file before it is accepted.
- Valid uploads are re-encoded to WebP, stripped of metadata and given a random filename under `uploads/products/`.
- Deleting a product deletes its uploaded image. Replacing an image deletes the previous one.
- Seed images live in `backend/seed_assets/` and are copied to `uploads/seed/` when seeding.

## Production notes

1. Build the frontend with `npm run build`.
2. Set production values in `backend/.env`: `APP_ENV=production`, `FLASK_DEBUG=false`, two different 32+ character secrets, `REFRESH_COOKIE_SECURE=true` and explicit `CORS_ORIGINS`. Startup refuses unsafe combinations.
3. Decide how the frontend is served:
   - **Separate static host:** keep `SERVE_FRONTEND=false`, serve `frontend/dist` with Nginx or a static host, and point `VITE_API_URL` at the API.
   - **Single Flask process:** set `SERVE_FRONTEND=true`; Flask serves `frontend/dist` and handles SPA fallback routes. If `dist` is missing, the API still starts and logs a warning.
4. Initialize the schema once: `flask --app wsgi.py init-db`. Seed demo data only when appropriate.
5. Run a production WSGI server, for example:

   ```bash
   cd backend
   gunicorn --workers 2 --bind 0.0.0.0:5000 wsgi:app
   ```

6. Persist both the database and `UPLOAD_FOLDER` outside ephemeral container storage.
7. **Serve over HTTPS in production.** Terminate TLS at a reverse proxy or managed load balancer and redirect HTTP to HTTPS. The refresh cookie is marked `Secure`, HSTS is enabled when `APP_ENV=production`, and browsers will reject a `SameSite=None` cookie without HTTPS. If the proxy forwards client details, enable Werkzeug's `ProxyFix` with an explicit trusted-proxy count so client IPs and scheme are correct; do not trust forwarded headers by default.
8. With multiple workers, set a shared `RATELIMIT_STORAGE_URI` such as Redis, and use PostgreSQL if write concurrency grows. In-memory limits and temporary lockout counters are per-process.
9. Back up the database and uploads together.

SQLite is ideal for this single-shop V1 and local demos. There is no migration framework: new security tables are created by `db.create_all`, but future column changes require either recreating the database or adding Alembic/Flask-Migrate.

## Testing

Backend:

```bash
cd backend
.venv/bin/pytest
```

The suite uses an in-memory database and covers password policy, token expiry, refresh rotation and reuse detection, cookie/origin checks, lockout, failed-login auditing, legacy-hash upgrades, product ownership, validation, search/filter/pagination, stock changes, availability and dashboard totals.

Frontend:

```bash
cd frontend
npm run lint
npm run build
```

## Demo data

The demo shop seeds six products across Bags, Footwear, Fabrics, Electronics, Beauty and Food & Spices. Some are intentionally low or out of stock so the dashboard has something useful to show.

To return the demo account to its original catalog after testing:

```bash
cd backend
flask --app run.py seed-demo --reset
```

Seeding is idempotent: the regular command does not duplicate products. `--reset` replaces only the demo shop's products.

## V1 scope and V2 path

V1 intentionally stops at the owner dashboard. It does not include a public storefront, checkout, payments, customer accounts or WhatsApp order messages.

The next version can build on the existing foundation:

1. Add a public shop slug or handle to `User` and open read-only catalog endpoints scoped to that handle.
2. Reuse the existing `Product.to_dict()` serializer and stock-status rules for public product cards.
3. Add a WhatsApp deep-link button using `https://wa.me/<number>?text=<encoded order message>`.
4. Add an email-verified password reset flow and optional multi-factor authentication. Password reset is deliberately absent from V1.
5. Introduce Flask-Migrate before the database schema evolves further.
6. Move image uploads to object storage and serve them through a CDN when traffic grows.

## Troubleshooting

- **Frontend shows API errors:** make sure Flask is running on port 5000 and that `VITE_PROXY_TARGET` matches.
- **Login rate limit or lockout:** registration is limited to 5 attempts per hour and login to 10 per minute per client. Five failed logins also lock that email for 15 minutes. Wait for the window to reset, or clear the `login_throttles` table during local development.
- **Signed out after a backend restart:** without `SECRET_KEY` and `JWT_SECRET_KEY` in `backend/.env`, development uses ephemeral secrets. Copy `.env.example` and set stable values to keep sessions across restarts.
- **Images do not load:** confirm the backend is serving `/uploads` and that `UPLOAD_FOLDER` still contains the files.
- **Reset all local data:** stop the backend, delete `backend/instance/shopcatalog.db`, remove generated files in `backend/uploads/` except `.gitkeep`, then start the backend again. The demo shop is recreated automatically when `SEED_DEMO=true`.
- **Demo images missing:** rerun `flask --app run.py seed-demo --reset`; the command copies packaged assets from `backend/seed_assets/` into the uploads folder.
