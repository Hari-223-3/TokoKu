# TokoKu — Company Profile & Price Catalog

Company profile and price catalog for the fashion brand **TokoKu**, with real login and online ordering backed by a REST API and database.

The public site is a single scrolling page: Home (storefront) → Catalog → About Us, no login required. Through the **Masuk** (Log in) button, clients can register, log in, order products, track their orders and cancel them, and administrators manage products, orders, cancellation requests and sales statistics.

The mobile app is for clients: browse the catalog, order, track or cancel orders, and ask the **AI shopping assistant**, which picks matching products from the catalog (free AI models through the OpenRouter API, called only from the backend, with a built-in keyword search as a fallback when no model is available).

| Part | Folder | Stack |
|---|---|---|
| Web app (public site + admin & client dashboards) | [`web-admin/`](web-admin) | React + Vite + React Router + Tailwind |
| Backend API | [`backend/`](backend) | Express + SQLite (better-sqlite3), bcrypt + JWT, OpenRouter API (OpenAI-compatible, plain `fetch`) |
| Mobile app (clients) | [`mobile-app/`](mobile-app) | React Native + Expo SDK 58 + React Navigation |

## Team

| Name | Role | Main contributions |
|---|---|---|
| Bill Gates Padma Thang | Frontend & mobile developer | Web app setup (Vite + React + Tailwind), UI and animations (GSAP, Motion, Lenis), mobile app (Expo), AI assistant through OpenRouter, cancel-order UI, backend deployment on Railway |
| Hari Nyo | Project lead & backend developer | Backend setup (Express + SQLite) and database schema, connecting the web app to the API, deployment to GitHub Pages, README, reviewing and merging pull requests |
| Jonathan Elbert Tjandra | Backend developer (orders) | Order endpoint with stock transaction, admin order-status changes, order cancellation feature (database migration, API, web and mobile components) |
| Villbert Wizley | Backend developer (auth & AI) | Register/login with bcrypt + JWT and the register page, product CRUD endpoints, seed data, keyword-search fallback for the AI assistant |

## Links

- Repository: https://github.com/Hari-223-3/TokoKu
- Website (GitHub Pages): https://hari-223-3.github.io/TokoKu/
- Backend API (Railway): https://tokoku-production-bb1ecf67.up.railway.app/api (check: [`/api/health`](https://tokoku-production-bb1ecf67.up.railway.app/api/health)). See [Deploying the backend](#deploying-the-backend-railway).
- Mobile app: run with Expo Go, see [Mobile app](#3-mobile-app-expo-go). `mobile-app/.env.example` already points to the deployed backend.

> **Note:** the website on GitHub Pages and the mobile app both call the same backend on Railway, so an order placed on the phone shows up in the web admin dashboard.

## Running locally

Requirements: [Node.js](https://nodejs.org/) 22 or newer (the deployed backend runs on Node 22). The commands below are for **Windows PowerShell**, run from the repository root.

### 1. Backend (http://localhost:3000/api)

```powershell
cd backend
npm install
Copy-Item .env.example .env   # then open .env and set JWT_SECRET to a long random string
npm run seed                  # creates backend/tokoku.db with the demo data (safe to re-run; it resets the data)
npm run dev                   # starts the API with auto-restart (use `npm start` without auto-restart)
```

Check that it runs: open http://localhost:3000/api/health. It should show `{"status":"ok", ...}`.

**AI shopping assistant (optional):** create an API key at [openrouter.ai/keys](https://openrouter.ai/keys), put it in `OPENROUTER_API_KEY` in `backend/.env`, then restart the backend (nodemon does not watch `.env`). By default the backend uses free models (`:free`); a free-tier OpenRouter account allows 50 free-model requests per day, and free models are sometimes busy, so the backend tries the next model in the list when one fails. Without a key, or when every model fails, the assistant falls back to a keyword search over the catalog (`backend/utils/keywordSearch.js`, no outside service) and says so in its reply. The key stays in the backend only; never put it in the web or mobile `.env`, because those values are bundled into the app where anyone can read them.

**Quick check of the whole flow:** with the backend running, `npm run smoke` registers a test client, places an order, changes its status as admin and checks stock, access rules (401/403) and the AI endpoint. It adds one test account and order, so run `npm run seed` afterwards to get the clean demo data back.

### 2. Web app (http://localhost:5173/TokoKu/)

Open a **second** terminal (keep the backend running):

```powershell
cd web-admin
npm install
Copy-Item .env.example .env   # VITE_API_URL=http://localhost:3000/api
npm run dev
```

Other web commands: `npm run build` (output in `web-admin/dist/`), `npm run lint`, and `npm run deploy` (build + publish to the `gh-pages` branch).

If the web app shows *"Tidak dapat terhubung ke server"*, the backend is not running or `VITE_API_URL` is wrong.

### 3. Mobile app (Expo Go)

Install **Expo Go** on your phone (Play Store / App Store). The phone and the laptop must be on the **same Wi-Fi**. Keep the backend running, then in a third terminal:

```powershell
cd mobile-app
npm install
npx expo start        # shows a QR code
```

Scan the QR code with Expo Go (Android) or the Camera app (iPhone). Log in with a client account, e.g. `budi` / `budi123`. Admin accounts are refused on mobile: admins use the web app.

To use the deployed backend on Railway, copy `.env.example` to `.env` before `npx expo start` (it already contains `EXPO_PUBLIC_API_URL` for Railway); restart `npx expo start` after changing `.env`. With `EXPO_PUBLIC_API_URL` empty, the app uses the laptop's IP address (the one Expo prints) with port 3000 instead, because `localhost` on a phone means the phone itself. If the app shows *"Tidak dapat terhubung ke server"*:

- Check that the phone and laptop are on the same Wi-Fi.
- Allow Node.js through the Windows firewall (private networks).
- Open `http://<laptop-IP>:3000/api/health` in the phone's browser to test the connection.
- Tunnel mode (`npx expo start --tunnel`) does not reach a local backend, so `EXPO_PUBLIC_API_URL` must point to a deployed one.

Product photos load from the GitHub Pages site (`EXPO_PUBLIC_IMAGE_BASE_URL`), because the database stores relative paths such as `images/products/hoodie-zip.jpg`.

## Deploying the web app (GitHub Pages)

GitHub Pages serves the built site from the `gh-pages` branch, which `npm run deploy` creates. Do not pick `main` as the Pages source: it holds the source code, not the built site.

1. Run the deploy from the web app folder:

   ```powershell
   cd web-admin
   npm run deploy      # builds the app and pushes dist/ to the gh-pages branch
   ```

2. Only the first time (already done for this repository): on GitHub, open **Settings → Pages**, keep Source on **Deploy from a branch**, choose branch **`gh-pages`** and folder **`/ (root)`**, then click **Save**.
3. After 1–2 minutes the update is live at https://hari-223-3.github.io/TokoKu/. Run `npm run deploy` again whenever the web app changes.

The site's address must match `base: '/TokoKu/'` in `web-admin/vite.config.js`. If the repository is renamed, change `base` to the new name (capital letters included). The build takes the backend address from `web-admin/.env.production` (the Railway URL); without that file it would call `http://localhost:3000/api`.

## Deploying the backend (Railway)

The backend runs on [Railway](https://railway.com), deployed from the `main` branch: every push to `main` redeploys it. Railway was chosen because the backend needs:

- **An always-on Node.js server, not serverless functions.** `better-sqlite3` is a native module and the database is a single file.
- **A persistent disk (volume).** Without one, many free hosts wipe files on every restart or redeploy, and every order is lost.

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Build command | automatic (`npm ci`) |
| Start command | `npm run seed:if-empty && npm start` |
| Healthcheck path | `/api/health` |
| Volume | mounted at `/data` (holds the SQLite file) |
| Node.js version | 22 (pinned in `engines` in `backend/package.json`; `better-sqlite3` needs 22 or newer, and a different Node version crashed with a segmentation fault) |
| Public domain | Settings → Networking → Generate Domain, target port `8080` |

| Environment variable | Value |
|---|---|
| `JWT_SECRET` | A new long random string, not the one from your laptop |
| `CORS_ORIGIN` | `https://hari-223-3.github.io` (no `/TokoKu`, no trailing `/`) |
| `DB_PATH` | `/data/tokoku.db` (a file on the volume; the folder must exist, so attach the volume first) |
| `RAILPACK_NODE_VERSION` | `22` (makes Railway's builder use the same Node version as `engines`) |
| `OPENROUTER_API_KEY` | OpenRouter API key for the AI assistant (optional) |
| `OPENROUTER_MODEL` | Optional; comma-separated model IDs, tried in order (default `baidu/ernie-5.5-flash-preview:free,particle-ai/particle-1:free,inclusionai/ling-3.2-flash:free`) |
| `PORT` | Usually set by the platform; the server already reads it |

`seed:if-empty` fills in the demo data only on the very first start, when the database is still empty. It never deletes existing data. Do not use `npm run seed` in the start command: it resets the whole database.

After the backend is live:

1. Open `https://<backend>/api/health`. It should return `{"status":"ok", ...}`.
2. **Web:** create `web-admin/.env.production` containing `VITE_API_URL=https://<backend>/api`, then run `npm run deploy` again. The API URL is not a secret, and `.gitignore` allows committing this one file.
3. **Mobile:** set `EXPO_PUBLIC_API_URL=https://<backend>/api` in `mobile-app/.env` and restart `npx expo start`.
4. From `backend/`, run `npm run smoke -- https://<backend>/api` to check the whole flow on the live server.
5. Update the links at the top of this README and on the first page of the design document.

All of these steps are done for the current deployment. Open `/api/health` a few minutes before a demo, and avoid pushing to `main` during a demo or recording, because each push restarts the backend.

## Demo accounts

Created by `npm run seed`. New client accounts can also be made on the **Daftar** (Register) page at `#/daftar` or in the mobile app.

| Username | Password | Role |
|---|---|---|
| admin | admin123 | Administrator |
| budi | budi123 | Client |
| sinta | sinta123 | Client |
| rina | rina123 | Client |
| andi | andi123 | Client |
| maya | maya123 | Client |

## API endpoints

Base URL: `https://tokoku-production-bb1ecf67.up.railway.app/api` (deployed) or `http://localhost:3000/api` (local). Requests and responses are JSON with camelCase fields. Protected routes need the header `Authorization: Bearer <token>`. Errors always look like `{ "message": "..." }` (in Indonesian) with a 400, 401, 403, 404, 409 or 429 status.

| Method | Endpoint | Auth | Request body | Response |
|---|---|---|---|---|
| `GET` | `/health` | No | – | `{ status: "ok", time }` |
| `POST` | `/auth/register` | No | `{ username, password, name }` | `201 { token, user }`. Always creates a **client** |
| `POST` | `/auth/login` | No | `{ username, password }` | `{ token, user }`, where `user` = `{ id, username, name, role }`. Wrong credentials → `401` |
| `GET` | `/auth/me` | Yes | – | `{ user }` (restores the session after a page refresh) |
| `GET` | `/products` | No | – | Product list. Public: active products only; with an admin token: all products |
| `GET` | `/products/:id` | No | – | One product, or `404` |
| `POST` | `/products` | Admin | `{ name, category, price, stock, estimatedDays, description?, imageUrl?, isActive? }` | `201` the new product |
| `PUT` | `/products/:id` | Admin | any of the product fields (partial update) | the updated product |
| `DELETE` | `/products/:id` | Admin | – | Hard delete, or soft delete (`isActive = false`) if the product appears in an order |
| `GET` | `/orders` | Admin | – | All orders with their items, newest first |
| `GET` | `/orders/mine` | Client | – | The logged-in client's orders |
| `POST` | `/orders` | Client | `{ items: [{ productId, qty }], shippingMethod, shippingAddress, notes? }` | `201` the new order. The server looks up prices, computes the total, order number and estimated arrival, and reduces stock in one transaction. Insufficient stock → `400` |
| `PATCH` | `/orders/:id/status` | Admin | `{ status }` (`Pending`, `Dibayar`, `Diproses`, `Dikirim`, `Selesai`) | the updated order. `409` if the order is cancelled or has a pending cancellation request |
| `PATCH` | `/orders/:id/cancel` | Client | `{ reason? }` (max 200 characters) | the updated order. A `Pending` order is cancelled right away; a `Dibayar` / `Diproses` order gets a cancellation request for the admin. See below |
| `PATCH` | `/orders/:id/cancel/approve` | Admin | – | the updated order, now `Dibatalkan`, with its stock returned |
| `PATCH` | `/orders/:id/cancel/reject` | Admin | – | the updated order, unchanged status, `cancelRequest = "rejected"` |
| `POST` | `/ai/recommend` | Client | `{ query }` (max 300 characters, e.g. `"outfit kondangan, budget 500 ribu"`) | `{ reply, recommendations: [{ product, reason }] }`, at most 3 products. See below |

Tokens expire after 1 day. Passwords are stored only as bcrypt hashes.

Every order in a response also carries `cancelRequest` (`none`, `requested` or `rejected`), `cancelReason`, `canCancel` (whether the **Batalkan Pesanan** button should show) and `cancelNeedsApproval` (whether cancelling only sends a request). The web and mobile apps read these fields instead of copying the rules.

**How order cancellation works:**

| Order status | What happens when the client cancels |
|---|---|
| `Pending` (not paid yet) | Cancelled right away: status becomes `Dibatalkan` and the stock goes back |
| `Dibayar`, `Diproses` | Only a request is sent. The admin approves it (status `Dibatalkan`, stock goes back) or rejects it (the order continues, and the client may ask again) |
| `Dikirim`, `Selesai`, `Dibatalkan` | Not possible anymore (`409`), because the order is already with the courier or finished |

While a request is waiting, the admin cannot change that order's status, so an order is never shipped after the client asked to cancel it. `Dibatalkan` is not in the admin's status dropdown: it is only reached through the cancellation flow, which keeps the stock correct. Cancelled orders are left out of revenue and best-seller numbers. The rules live in `backend/db.js` (`CANCELLABLE_STATUSES`, `DIRECT_CANCEL_STATUSES`).

**How `/ai/recommend` works:**

1. The backend sends the active, in-stock products (name, category, price, description, but no customer data) and the client's question to OpenRouter's OpenAI-compatible `POST /chat/completions`. The models in `OPENROUTER_MODEL` are tried in order: if one is busy (429), fails, or returns an empty / non-JSON answer, the next one is tried, all within 45 seconds in total. See the model list at https://openrouter.ai/models.
   If no model gives a usable answer, or `OPENROUTER_API_KEY` is not set, the backend answers with a keyword search instead: it matches words from the question (plus simple synonyms such as *kondangan* → dress, blouse, formal) against product names, categories and descriptions, respects a budget like *"500 ribu"*, and returns up to 3 products in the same response shape.
2. The prompt asks for JSON only, in the shape `{ reply, recommendations: [{ productId, reason }] }`. The backend also accepts JSON wrapped in a code block or preceded by `<think>` text.
3. Every `productId` is checked against the database. Unknown, inactive and sold-out products are dropped, so the AI cannot recommend a product that does not exist.
4. If the model's content filter blocks the question, the endpoint answers `400` with a request to rephrase it. The call times out after 30 seconds.

Possible errors:

| Status | When |
|---|---|
| `400` | Empty or too-long question |
| `429` | More than 10 questions per 10 minutes per user |

A missing API key, busy models, a used-up daily quota or a failed model no longer return an error: the keyword-search fallback answers instead, and the real error goes to the server log only.

## Database tables

SQLite file `backend/tokoku.db`, or the path in `DB_PATH` (not committed; created by `npm run seed`). The schema is in `backend/db.js` and foreign keys are enforced (`PRAGMA foreign_keys = ON`). Prices are whole rupiah (`INTEGER`) and dates are `TEXT` in `YYYY-MM-DD` format.

| Table | Column | Type | Notes |
|---|---|---|---|
| `users` | `id` | INTEGER | PRIMARY KEY, auto-increment |
| | `username` | TEXT | NOT NULL, UNIQUE (stored in lowercase) |
| | `password_hash` | TEXT | NOT NULL (bcrypt) |
| | `name` | TEXT | NOT NULL |
| | `role` | TEXT | `administrator` or `client` |
| `products` | `id` | INTEGER | PRIMARY KEY, auto-increment |
| | `name`, `category` | TEXT | NOT NULL |
| | `price` | INTEGER | > 0 (rupiah) |
| | `stock` | INTEGER | ≥ 0 |
| | `description`, `image_url` | TEXT | optional (empty string) |
| | `estimated_days` | INTEGER | > 0, delivery estimate in days |
| | `is_active` | INTEGER | 1 = shown in catalog, 0 = hidden |
| `orders` | `id` | INTEGER | PRIMARY KEY |
| | `order_number` | TEXT | UNIQUE, format `INV-YYYYMMDD-XXX` |
| | `customer_id` | INTEGER | FOREIGN KEY → `users.id` |
| | `total_amount` | INTEGER | computed by the server |
| | `status` | TEXT | `Pending`, `Dibayar`, `Diproses`, `Dikirim`, `Selesai`, `Dibatalkan` |
| | `shipping_method` | TEXT | `JNE Reguler`, `JNE Express`, `J&T`, `SiCepat` |
| | `shipping_address`, `notes` | TEXT | |
| | `estimated_arrival`, `created_at` | TEXT | `YYYY-MM-DD` |
| | `cancel_request` | TEXT | `none`, `requested` or `rejected` (default `none`) |
| | `cancel_reason` | TEXT | client's reason for cancelling, max 200 characters (optional) |
| `order_items` | `id` | INTEGER | PRIMARY KEY, auto-increment |
| | `order_id` | INTEGER | FOREIGN KEY → `orders.id`, ON DELETE CASCADE |
| | `product_id` | INTEGER | FOREIGN KEY → `products.id` |
| | `product_name` | TEXT | copied when ordering |
| | `qty` | INTEGER | > 0 |
| | `price_at_purchase` | INTEGER | copied when ordering |

Relationships: one user has many orders, one order has many order items, and one product appears in many order items. `product_name` and `price_at_purchase` are copied into `order_items` on purpose, so order history does not change when a product is later renamed or repriced.

An older database (for example the one on the Railway volume) is upgraded automatically when the server starts: if the `orders` table does not have `Dibatalkan` or the `cancel_*` columns yet, `backend/db.js` rebuilds it once and copies every order over. No data is lost and `npm run seed` is not needed.

## Pages (web app)

| Route | Area | Content |
|---|---|---|
| `#/` | Public | **Single scrolling page:** storefront Home → Catalog → About Us |
| `#/about` | Public | Same page, automatically scrolls to the About Us (company profile) section |
| `#/katalog` | Public | Same page, automatically scrolls to the Catalog section (`?kategori=` / `?q=` to filter). The **Pesan** (Order) button → login → order form |
| `#/login` | Store | Login with loading & error states (the demo account shortcut buttons were removed, see [Demo accounts](#demo-accounts)) |
| `#/daftar` | Store | Register a new client account |
| `#/dashboard` | Store | Admin: overview, orders, best sellers, products. Client: overview, my orders, catalog |
| `#/dashboard?view=pesanan` | Store | Admin: all orders, with a dropdown to change each order's status, a **Minta Dibatalkan** tab, and buttons to approve or reject cancellation requests. Client: my orders, with a **Batalkan Pesanan** button |
| `#/dashboard?view=statistik` | Store | Admin: Sales Statistics: period filter, KPIs, daily revenue chart, revenue by category, order status, best sellers (cancelled orders not counted) |
| `#/form` | Store | Admin: add/edit product (`?id=`). Client: create an order (`?productId=`) |

The company profile content lives in `web-admin/src/data/company.js`. Store logo: `web-admin/public/images/logo-mark.png` (the emblem cropped from `docs/brand/logo-tokoku.jpg`), used through the `src/components/Logo.jsx` component; the favicon is `web-admin/public/favicon.png`. Product photos are in `web-admin/public/images/products/`, with their sources and licenses in `CREDITS.md`. The demo data (products, orders, users) lives in `backend/data/seedData.js`.

## Screens (mobile app)

Clients only. After login there is a bottom tab bar with four tabs; product detail and the order form open on top of it.

| Screen | File (`mobile-app/src/screens/`) | Endpoint |
|---|---|---|
| Login / Register | `LoginScreen.js` | `POST /auth/login`, `POST /auth/register`, `GET /auth/me` (restores the session) |
| Catalog: search + category filter | `CatalogScreen.js` | `GET /products` |
| Product detail | `ProductDetailScreen.js` | `GET /products/:id` |
| Create order | `OrderFormScreen.js` | `POST /orders` (the address is prefilled from the last order) |
| AI assistant | `AssistantScreen.js` | `POST /ai/recommend` |
| My orders + status progress | `OrdersScreen.js` | `GET /orders/mine` (reloaded each time the tab opens) |
| Cancel order (inside each order card) | `../components/CancelOrderSection.js` | `PATCH /orders/:id/cancel` |
| Account / log out | `AccountScreen.js` | – |

The token is stored encrypted on the phone with `expo-secure-store`. When the server rejects it (expired after 1 day), the app logs out and asks to log in again.
