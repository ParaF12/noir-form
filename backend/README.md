# OnDeck Global — Backend REST API

Laravel 11 / PHP 8.5 / MySQL 8 **REST-only** backend powering the OnDeck Global editorial & fashion storefront. No Blade, no Nova, no Filament — all administration is via JSON API.

---

## 1. Stack

| Layer        | Technology                                |
| ------------ | ----------------------------------------- |
| Language     | PHP 8.5 NTS x64                           |
| Framework    | Laravel 11.56                             |
| Auth         | Laravel Sanctum bearer tokens only        |
| Database     | MySQL 8 (production) · SQLite 3 (tests)   |
| File storage | Laravel `public` disk (`storage/app/public`) symlinked via `php artisan storage:link` |
| Tests        | PHPUnit (ships with `tests/CreatesApplication.php` trait + `RefreshDatabase`) |

---

## 2. Prerequisites & Environment Wrapper (Windows sandbox)

Because Windows locked %AppData% writes, all PHP/Composer invocations **MUST** set these three env vars:

```powershell
$env:PHPRC              = 'c:\Users\MOON\Desktop\Design2\.php-certs'
$env:COMPOSER_HOME      = 'c:\Users\MOON\Desktop\Design2\.composer'
$env:COMPOSER_CACHE_DIR = 'c:\Users\MOON\Desktop\Design2\.composer-cache'
```

Also set a mirror (packagist.org timeouts in this region):

```powershell
# Project-local mirror (already committed to composer.json → config.repositories.packagist)
# Aliyun works for all packages: https://mirrors.aliyun.com/composer/
```

The workspace override INI at `.php-certs\php.ini` already:
- Sets absolute `extension_dir = "C:\Program Files\php-8.5.0\ext\"`
- Enables 13 extensions including `pdo_mysql`, `fileinfo`, `gd`, `zip`, `intl`, `curl`, `openssl`, `mbstring`, `exif`, `sodium`, `sqlite3`
- Points `curl.cainfo` / `openssl.cafile` at the workspace copy of `cacert.pem` (curl.se 2026)

---

## 3. Initial Setup

```powershell
# 0. Enter backend root
cd c:\Users\MOON\Desktop\Design2\backend

# 1. Wrapper env (repeat for every terminal session)
$env:PHPRC='c:\Users\MOON\Desktop\Design2\.php-certs'
$env:COMPOSER_HOME='c:\Users\MOON\Desktop\Design2\.composer'
$env:COMPOSER_CACHE_DIR='c:\Users\MOON\Desktop\Design2\.composer-cache'

# 2. Install vendor (116 packages / 62.4 MB)
& 'C:\Program Files\php-8.5.0\php.exe' `
    C:\Users\MOON\Desktop\Design2\.composer\composer.phar install --no-interaction

# 3. Generate APP_KEY if .env.example copied to .env without one
Copy-Item .env.example .env
& 'C:\Program Files\php-8.5.0\php.exe' artisan key:generate

# 4. Public disk symlink (so /storage/* URLs serve storage/app/public/*)
& 'C:\Program Files\php-8.5.0\php.exe' artisan storage:link
```

---

## 4. Database Setup

### 4.1 MySQL 8 (recommended for production/dev)

Use the shipped `.env` defaults or edit these values:

```dotenv
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=ondeck_global
DB_USERNAME=root
DB_PASSWORD=
```

Then run:

```powershell
& 'C:\Program Files\php-8.5.0\php.exe' artisan migrate:fresh --seed
```

This creates 13 tables and seeds:

| Seeder             | Rows | Notes                                                               |
| ------------------ | ---- | ------------------------------------------------------------------- |
| AdminUserSeeder    | 1    | `admin@ondeck.test` / `password1234` (role=admin, email verified)  |
| ProductsSeeder     | 22   | Exact parity with the frontend `products.js` file. 3 sold-out ids: 18 (Socks 3pk), 20 (Cashmere Scarf), 22 (Fedora). Gallery image `[0]` is the bundled local thumbnail copied into `storage/app/public/products/`. |
| ArticlesSeeder     | 6    | Exact parity with frontend `articles.js` — author JSON, 5+ content blocks each. |
| SiteConfigSeeder   | 4 KV | `free_shipping_threshold_baht = 5250`, `flat_shipping_cost_baht = 525`, store info + Bangkok Bank / PromptPay details |

### 4.2 SQLite 3 (tests only)

PHPUnit uses the override in `phpunit.xml`:

```xml
<env name="DB_CONNECTION" value="sqlite"/>
<env name="DB_DATABASE"   value="database/database.sqlite"/>
```

The file `database/database.sqlite` already exists (0 bytes is fine). Tests use `RefreshDatabase` + `protected bool $seed = true`, so every run drops and re-seeds the 13 tables automatically.

---

## 5. Run the server

```powershell
& 'C:\Program Files\php-8.5.0\php.exe' artisan serve --host=127.0.0.1 --port=8000
```

The API is available at `http://127.0.0.1:8000/api/…` and preflight CORS headers are configured for the frontend Vite dev server at `http://localhost:5173` / `http://127.0.0.1:5173` (see `config/cors.php`).

Quick smoke:

```powershell
curl -s http://127.0.0.1:8000/api/config/constants | ConvertFrom-Json | % data | % pricing
# free_shipping_threshold_baht : 5250
# flat_shipping_cost_baht      : 525
# currency                     : THB
# symbol                       : ฿

curl -s -X OPTIONS http://127.0.0.1:8000/api/products `
    -H 'Origin: http://localhost:5173' `
    -H 'Access-Control-Request-Method: GET' `
    -D - | Select-Object -First 15
# HTTP/1.1 204 No Content
# Access-Control-Allow-Origin: http://localhost:5173
# Access-Control-Allow-Methods: GET
```

---

## 6. API Summary (40 total routes, all JSON)

| Surface     | Method & URI                               | Auth                        | Description                                                              |
| ----------- | ------------------------------------------ | --------------------------- | ------------------------------------------------------------------------ |
| **Public**  | `GET /api/products`                        | —                           | Paginated, filterable by category/size/availability/price/sort/per_page |
|             | `GET /api/products/{slug_or_id}`           | —                           | Detail, look up by slug first, then id. 404 JSON if not found.          |
|             | `GET /api/articles`                        | —                           | Paginated, filter category/featured sort newest/oldest/title_asc        |
|             | `GET /api/articles/{slug_or_id}`           | —                           | Same slug-first/id fallback pattern.                                     |
|             | `GET /api/config/constants`                | —                           | Pricing thresholds, categories, sizes, nav, store, bank.                |
|             | `POST /api/contact`                        | —                           | Creates `MSG-######` reference (6 digit unique). 201 {data,status,submitted_at} |
| **Auth**    | `POST /api/auth/register`                  | —                           | Forced role=customer, returns sanctum bearer token.                     |
|             | `POST /api/auth/login`                     | —                           | Credentials → bearer token.                                              |
|             | `POST /api/auth/logout`                    | Sanctum                     | Deletes current access token.                                            |
|             | `POST /api/auth/forgot-password`           | —                           | Logs a reset link (log driver in tests/dev env)                          |
|             | `POST /api/auth/reset-password`            | —                           | Users password broker reset.                                             |
|             | `GET /api/auth/me`                         | Sanctum                     | Returns authenticated user shape.                                        |
|             | `GET /api/auth/me/addresses`               | Sanctum                     | Addresses + default id                                                   |
|             | `PUT /api/auth/me/addresses`               | Sanctum                     | Upsert shipping/billing label rows                                       |
|             | `GET /api/auth/me/orders`                  | Sanctum                     | Paginated 10/page with items snapshot                                    |
| **Cart**    | `GET /api/cart`                            | Sanctum or `X-Guest-Token`  | Summary (items, subtotal, shipping, total, total_items, guest_token)     |
|             | `POST /api/cart`                           | Sanctum or `X-Guest-Token`  | Add item. If neither provided, a new UUID guest token is created + returned in BOTH the response `data.summary.guest_token` AND the `X-Guest-Token` response header — you must carry this on subsequent calls! |
|             | `PUT /api/cart/{itemId}`                   | same                        | Update qty. Passing `qty: 0` removes the line item.                     |
|             | `DELETE /api/cart/{itemId}`                | same                        | Remove line item                                                         |
|             | `DELETE /api/cart`                         | same                        | Clear entire cart                                                        |
| **Checkout**| `POST /api/checkout/submit`                | Sanctum or `X-Guest-Token`  | Multipart form with `payment_slip` (jpeg/jpg/png/pdf ≤ 2MB). Atomic DB transaction + bank-transfer snapshot + `ONDECK-######` order number (6-digit unique). Subtotal ≥ 5250 → free shipping, else flat 525 THB |
| Order Status| `GET /api/orders/{orderNum}/status`        | `X-Order-Email` header OR Sanctum owner match | Unauthorized → 403. Wrong email case-insensitive → 403. Returns 200 with estimated_delivery_text, items, shipping_snapshot, payment_slip_url |
| **Admin**   | Prefix `/api/admin`, middleware `auth:sanctum` + `admin` role gate 403 | Only users with `role=admin` |
|             | `GET /POST/PUT/DELETE /api/admin/products`| admin gate                  | CRUD + gallery uploads (jpg/jpeg/png/webp up to 5MB)                     |
|             | `GET /POST/PUT/DELETE /api/admin/articles`| admin gate                  | CRUD + cover/hero image uploads                                          |
|             | `GET /api/admin/orders`                    | admin gate                  | Filter status/email/date_from/date_to/search (order number or email) 15/page with items |
|             | `GET /api/admin/orders/{id}`               | admin gate                  | Detail with `payment_slip_url` computed                                  |
|             | `PATCH /api/admin/orders/{id}/status`      | admin gate                  | FSM transition validation + null-only timestamp writes. Allowed only: `pending_payment → paid \| cancelled; paid → shipped \| cancelled; shipped → delivered; delivered/cancelled = ∅` (422 on invalid with `error: invalid_transition`) |
|             | `GET /PUT /api/admin/config`               | admin gate                  | Get/set pricing thresholds, store name/email/phone, bank_transfer_details JSON, store address/tax id via `SiteConfig::set/get` KV cache |
|             | `GET /api/admin/messages`                  | admin gate                  | Filter search (name/email/subject), read/unread, 20/page newest first    |
|             | `GET /api/admin/messages/{id}`             | admin gate                  | Detail of a single `MSG-######` inbound contact record                   |
|             | `PATCH /api/admin/messages/{id}/read`      | admin gate                  | Set `read_at = now()` only once (null-only write)                        |

---

## 7. Default Admin Credentials

Seeded via `database/seeders/AdminUserSeeder.php`:

| Field    | Value                    |
| -------- | ------------------------ |
| Email    | `admin@ondeck.test`      |
| Password | `password1234`           |
| Role     | `admin` (verified email) |

After login, the response returns a Sanctum bearer token you pass as `Authorization: Bearer <token>` to all `/api/admin/*` endpoints. A non-admin user hitting those routes gets HTTP 403 JSON; a missing token returns 401.

---

## 8. Running the test suite

```powershell
$env:PHPRC='c:\Users\MOON\Desktop\Design2\.php-certs'
$env:COMPOSER_HOME='c:\Users\MOON\Desktop\Design2\.composer'
$env:COMPOSER_CACHE_DIR='c:\Users\MOON\Desktop\Design2\.composer-cache'
$env:DB_CONNECTION='sqlite'
$env:DB_DATABASE=(Resolve-Path database\database.sqlite).Path

& 'C:\Program Files\php-8.5.0\php.exe' artisan test --no-coverage
# Expected: OK, 0 failures / 0 errors / ~18 risky / 125 assertions
```

Current assertion matrix (`tests/Feature/OnDeckBackendTest.php`):

1. Public Products: pagination meta.total = 22, per_page = 12
2. Public Products: category & size filters
3. Public Products: slug lookup + 404 JSON
4. Public Articles: meta.total = 6, featured filter
5. Public Articles: author JSON + content blocks count
6. Public Config: THB 5250 / 525 / sizes R-M-L-XL / 7 categories
7. Public Contact: MSG-###### 201 + 422 invalid
8. Auth: register → me (200) → me no-token (401) → admin login (200)
9. Admin gate: no token (401) / customer (403) / admin (200)
10. Cart math: free at subtotal ≥ 5250 · flat 525 below · sold-out 422
11. Cart: qty = 0 auto-removes
12. Checkout: 2 items → subtotal 9350 → free shipping → order number → status gating 403/403/200 → cart cleared
13. Admin FSM: pending→delivered 422 → pending→paid OK → paid→delivered 422 → paid→shipped→delivered OK → delivered→cancelled 422 (timestamps set only once)
14. CORS: OPTIONS /api/products → 204 + ACAO / ACAM headers
15. Admin Products CRUD: create 201 → partial update preserves description/material → delete
16. Admin Config GET + PUT with bank_transfer_details JSON

---

## 9. CORS & Frontend Integration

- Allowed origins (see `config/cors.php`):
  - `http://localhost:5173`
  - `http://127.0.0.1:5173`
  - value of `APP_URL` env var
- Paths matched: `api/*`, `storage/*`, `up`, `sanctum/csrf-cookie`
- `supports_credentials = true` (for any future cookie-based flows)
- HandleCors is in the default global middleware stack at index 3 (InvokeDeferredCallbacks → TrustHosts → TrustProxies → **HandleCors** → PreventRequestsDuringMaintenance → …) so preflights short-circuit with HTTP 204 before route dispatch

The React frontend (Vite at `localhost:5173`) can therefore immediately fetch JSON via `fetch()` — no proxying needed for dev.

---

## 10. Data Contracts & Parity with Frontend

| Entity   | Source-of-truth for seeded data                     | Paths                                                                                   |
| -------- | --------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Products | `frontend/src/data/products.js` (lines 9–608)        | Synced 1:1 into `database/seeders/ProductsSeeder.php` (22 rows, same slugs/categories/sale/new/featured/sold_out) |
| Articles | `frontend/src/data/articles.js` (lines 10–196)       | Synced 1:1 into `database/seeders/ArticlesSeeder.php` (6 rows, same author JSON, 5+ content blocks) |
| Pricing  | `frontend/src/context/CartContext.jsx` (THB math)    | Mirrored server-side in `app/Services/CartService.php` — flat ฿525 below 5250, free at or above |
| Checkout | `frontend/src/pages/Checkout/Checkout.jsx` (fields)  | Field parity with `app/Http/Requests/Checkout/SubmitCheckoutRequest.php` rules + `prepareForValidation()` shipping→billing clone |
| Cart key | Frontend adds by productId+size tuple               | Server `cart_items` UNIQUE(cart_id, product_id, size) — same composite uniqueness      |

---

## 11. Sold-out, FSM, snapshot immutability

1. **Sold-out guard double-checked on checkout** — CheckoutController loops items after CartService summary and re-checks `sold_out` flag, returning 409 `{affected:[product_ids]}` before DB write.
2. **Order line items are immutable snapshots** — `order_items` stores `unit_price`, `name`, `slug`, `size` at purchase time, via `forceFill()` (NOT FK `product_id` price joins), so future product price changes never affect old orders.
3. **Order status FSM timestamps are write-once** — `paid_at`, `shipped_at`, `delivered_at`, `cancelled_at` overwrite only when currently NULL; transitions that skip stages (e.g. paid → delivered) return HTTP 422.
