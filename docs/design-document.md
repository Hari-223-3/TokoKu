# TokoKu — Design Document (content for Weeks 10–15)

> **For the team:** this file holds ready-to-paste content for every section of `TokoKu_DesignDocument.docx`. Copy each section into the Word document and insert the PNG files from [`diagrams/`](diagrams). The `.mmd` files next to them are the diagram sources: edit one, then paste it into [mermaid.live](https://mermaid.live) to export a new PNG. Section 7 still needs real screenshots.

---

## First page

| | |
|---|---|
| Team | TokoKu |
| Members | Bill Gates Padma Thang (01881250023), Jonathan Elbert Tjandra (01881250017), Hari Nyo (01881250015), Villbert Wizley (01881250035) |
| GitHub repository | https://github.com/Hari-223-3/TokoKu |
| Web app (GitHub Pages) | https://hari-223-3.github.io/TokoKu/ |
| Backend API (Railway) | https://tokoku-production-bb1ecf67.up.railway.app/api |
| Mobile app | Expo Go (demo on phone) |
| Last updated | _date of submission_ |

---

## Section 1 — Project Overview

TokoKu is an online store for a fashion brand. Customers use the mobile app (or the website) to browse the catalog, place orders, follow each order's status, and ask an AI shopping assistant that recommends products from the catalog for an occasion or a budget. The store administrator uses the web dashboard to manage products and stock, move orders through their statuses, and read sales statistics, while visitors can see the company profile and price catalog without logging in. TokoKu gives the brand one place for its catalog and orders: the server calculates prices, totals and stock, so they no longer depend on manual work, and customers can check their order status without contacting the store.

---

## Section 2 — User Roles & Use Cases

### 2a. User roles

| Role | Platform | Description |
|---|---|---|
| Visitor | Web | Views the company profile and price catalog without logging in |
| Client | Mobile + Web | Registers, orders products, tracks orders, asks the AI assistant |
| Administrator | Web | Manages products and stock, updates order statuses, views sales statistics |

### 2b. Use case list

| # | Actor | Use case | Priority | Platform |
|---|---|---|---|---|
| UC-1 | Visitor | View company profile & catalog | Must have | Web |
| UC-2 | Client | Register an account | Must have | Web, Mobile |
| UC-3 | Client, Administrator | Log in | Must have | Web, Mobile (client only) |
| UC-4 | Client | View catalog & product detail (search, filter by category) | Must have | Web, Mobile |
| UC-5 | Client | Place an order | Must have | Web, Mobile |
| UC-6 | Client | Track my orders and their status | Must have | Web, Mobile |
| UC-7 | Client | AI: get product recommendations | Must have (course requirement) | Mobile |
| UC-8 | Administrator | Add / edit products (incl. hide a product) | Must have | Web |
| UC-9 | Administrator | View all orders | Must have | Web |
| UC-10 | Administrator | Update order status | Must have | Web |
| UC-11 | Administrator | View sales statistics | Should have | Web |
| UC-12 | Client | Cancel a pending order | Should have | Not built, see Section 8 |

### 2c. Use case diagram

![Use case diagram](diagrams/use-case.png)

---

## Section 3 — System Architecture

![System architecture](diagrams/architecture.png)

| Part | Technology | Users | Talks to |
|---|---|---|---|
| Web app | React + Vite + React Router + Tailwind, hosted on GitHub Pages | Visitor, Client, Administrator | Backend, over HTTPS (REST/JSON, JWT in the `Authorization` header) |
| Mobile app | React Native + Expo SDK 58 + React Navigation, run in Expo Go | Client | Backend, over HTTPS (REST/JSON, JWT stored with `expo-secure-store`) |
| Backend API | Node.js 22 + Express, hosted on Railway (port 3000 locally), 14 endpoints | – | SQLite database; OpenRouter API for the AI assistant |
| Database | SQLite file `tokoku.db` (better-sqlite3), on a Railway volume at `/data` so data survives restarts | – | Read and written only by the backend |
| AI service | OpenRouter API (OpenAI-compatible), free models tried in order (ERNIE 5.5 Flash, Particle-1, Ling 3.2 Flash) | – | Called only by the backend. The API key never reaches the web or mobile app |

---

## Section 4 — Data Model (ER Diagram)

![ER diagram](diagrams/er.png)

Relationships:

- One user (client) places many orders: `orders.customer_id` → `users.id`.
- One order contains one or more order items: `order_items.order_id` → `orders.id`, deleted together with the order (`ON DELETE CASCADE`).
- One product appears in many order items: `order_items.product_id` → `products.id`.

| Table: `users` | | |
|---|---|---|
| `id` | INTEGER | PRIMARY KEY, auto-increment |
| `username` | TEXT | NOT NULL, UNIQUE, stored in lowercase |
| `password_hash` | TEXT | NOT NULL, bcrypt hash (the password itself is never stored) |
| `name` | TEXT | NOT NULL |
| `role` | TEXT | `administrator` or `client` (CHECK) |

| Table: `products` | | |
|---|---|---|
| `id` | INTEGER | PRIMARY KEY, auto-increment |
| `name` | TEXT | NOT NULL |
| `category` | TEXT | NOT NULL: Pakaian Pria, Pakaian Wanita, Sepatu, Tas, Aksesoris |
| `price` | INTEGER | NOT NULL, > 0, whole rupiah |
| `stock` | INTEGER | NOT NULL, ≥ 0 |
| `description` | TEXT | optional |
| `image_url` | TEXT | optional, path of the product photo |
| `estimated_days` | INTEGER | NOT NULL, > 0, delivery estimate |
| `is_active` | INTEGER | 1 = shown in the catalog, 0 = hidden |

| Table: `orders` | | |
|---|---|---|
| `id` | INTEGER | PRIMARY KEY, auto-increment |
| `order_number` | TEXT | NOT NULL, UNIQUE, `INV-YYYYMMDD-XXX` |
| `customer_id` | INTEGER | FOREIGN KEY → `users.id` |
| `total_amount` | INTEGER | NOT NULL, computed by the server |
| `status` | TEXT | `Pending`, `Dibayar`, `Diproses`, `Dikirim`, `Selesai` (CHECK) |
| `shipping_method` | TEXT | `JNE Reguler`, `JNE Express`, `J&T`, `SiCepat` |
| `shipping_address` | TEXT | NOT NULL |
| `estimated_arrival` | TEXT | `YYYY-MM-DD`, computed by the server |
| `notes` | TEXT | optional |
| `created_at` | TEXT | `YYYY-MM-DD` |

| Table: `order_items` | | |
|---|---|---|
| `id` | INTEGER | PRIMARY KEY, auto-increment |
| `order_id` | INTEGER | FOREIGN KEY → `orders.id`, ON DELETE CASCADE |
| `product_id` | INTEGER | FOREIGN KEY → `products.id` |
| `product_name` | TEXT | copied from the product when ordering |
| `qty` | INTEGER | NOT NULL, > 0 |
| `price_at_purchase` | INTEGER | copied from the product when ordering |

Design decisions:

- **Prices are copied into each order item.** `product_name` and `price_at_purchase` are stored in `order_items`, so an old order does not change when a product is renamed or repriced later.
- **Products that appear in an order are hidden, not deleted** (`is_active = 0`), so order history stays complete.
- **Money is stored as whole rupiah (`INTEGER`)**, which avoids rounding errors from decimal numbers.

---

## Section 5 — API Endpoints

Base URL: `https://tokoku-production-bb1ecf67.up.railway.app/api` (deployed on Railway) or `http://localhost:3000/api` (local). Requests and responses are JSON. "Yes" in the Auth column means the request needs `Authorization: Bearer <JWT>`. The token comes from login or register and is valid for 1 day.

| Method | Endpoint | Auth required? | Request body | Response |
|---|---|---|---|---|
| `GET` | `/health` | No | – | `{ status: "ok", time }` |
| `POST` | `/auth/register` | No | `{ username, password, name }` | `201 { token, user }`. Always creates a client |
| `POST` | `/auth/login` | No | `{ username, password }` | `{ token, user: { id, username, name, role } }`. Wrong credentials → `401` |
| `GET` | `/auth/me` | Yes | – | `{ user }`, used to restore the session after a refresh or app restart |
| `GET` | `/products` | No | – | Product list. Active products only, or all products with an admin token |
| `GET` | `/products/:id` | No | – | One product, or `404` |
| `POST` | `/products` | Yes (admin) | `{ name, category, price, stock, estimatedDays, description?, imageUrl?, isActive? }` | `201` the new product |
| `PUT` | `/products/:id` | Yes (admin) | Any product fields (partial update) | The updated product |
| `DELETE` | `/products/:id` | Yes (admin) | – | Deletes the product, or hides it (`isActive = false`) if it appears in an order |
| `GET` | `/orders` | Yes (admin) | – | All orders with their items, newest first |
| `GET` | `/orders/mine` | Yes (client) | – | The logged-in client's orders |
| `POST` | `/orders` | Yes (client) | `{ items: [{ productId, qty }], shippingMethod, shippingAddress, notes? }` | `201` the new order. The server reads prices, computes the total, order number and estimated arrival, and reduces stock in one transaction. Not enough stock → `400` |
| `PATCH` | `/orders/:id/status` | Yes (admin) | `{ status }` | The updated order |
| `POST` | `/ai/recommend` | Yes (client) | `{ query }`, 1–300 characters | `{ reply, recommendations: [{ product, reason }] }`, at most 3 products |

**Errors** always have the form `{ "message": "..." }` (in Indonesian) with these status codes:

| Status | Meaning |
|---|---|
| `400` | Invalid input |
| `401` | Not logged in, or the token expired |
| `403` | Wrong role |
| `404` | Not found |
| `409` | Username already taken |
| `429` | Too many AI questions |
| `503` | AI service unavailable |

**AI endpoint: `POST /api/ai/recommend`**

1. The client sends a question such as `"outfit kondangan, budget 500 ribu"`.
2. The backend sends the list of active, in-stock products (id, name, category, price, description; no customer data) together with the question to the OpenRouter API, trying the configured free models in order until one gives a valid answer.
3. The prompt instructs the model to answer only with JSON in the shape `{ reply, recommendations: [{ productId, reason }] }`.
4. The backend checks every `productId` against the database and drops unknown, hidden or sold-out products, so the assistant cannot recommend a product that does not exist. It returns at most 3.

Example response:

```json
{
  "reply": "Untuk kondangan dengan budget 500 ribu, dress satin ini paling pas.",
  "recommendations": [
    { "product": { "id": 7, "name": "Dress Satin Slip, Champagne", "price": 459000, "...": "..." },
      "reason": "Bahan satin terlihat elegan untuk acara formal dan masih di bawah budget." }
  ]
}
```

Safeguards:

- The API key is stored only in the backend's environment variables.
- Each client can ask at most 10 questions per 10 minutes (`429` after that).
- If every model fails, the 45 s time limit runs out, or no API key is set, the endpoint returns `503` with a friendly message, and the rest of the app keeps working.

---

## Section 6 — Activity Diagrams

**6.1 Login / registration.** The server validates the input, rejects a username that is already taken (409) or a wrong password (401), and returns a JWT. Administrators are sent to the web dashboard; the mobile app accepts clients only.

![Activity diagram: login and registration](diagrams/activity-login.png)

**6.2 Placing an order.** Prices and stock are read from the database, not from the app. Checking stock, saving the order and reducing stock happen in one transaction: if any item has too little stock, nothing is saved. The administrator then moves the order through its statuses, and the client sees each change in *My Orders*.

![Activity diagram: placing an order](diagrams/activity-order.png)

**6.3 AI product recommendation.** The backend validates the question and applies the per-user limit, sends the catalog to the OpenRouter API, and keeps only products that really exist and are in stock.

![Activity diagram: AI product recommendation](diagrams/activity-ai.png)

---

## Section 7 — UI Design

Replace each line below with a screenshot of the running app (web: browser at `http://localhost:5173/TokoKu/`; mobile: screenshot from the phone in Expo Go).

**Web (visitor, client, administrator)**

| Screen | What the user does |
|---|---|
| Home + Catalog + About Us (`#/`) | Visitor browses the storefront, filters the catalog by category or keyword, reads the company profile |
| Login / Register (`#/login`, `#/daftar`) | Logs in, or creates a client account |
| Admin dashboard (`#/dashboard`) | Sees revenue, orders, best sellers and low-stock products at a glance |
| Admin orders (`#/dashboard?view=pesanan`) | Views all orders and changes each status from a dropdown |
| Sales statistics (`#/dashboard?view=statistik`) | Filters by period; reads KPIs, daily revenue, revenue by category and order status |
| Product form (`#/form?id=`) | Admin adds or edits a product with validation |
| Order form (`#/form?productId=`) | Client orders a product: quantity, courier, address |
| Client dashboard (`#/dashboard`) | Client sees their orders and the catalog |

**Mobile (client)**

| Screen | What the user does |
|---|---|
| Login | Logs in with a client account; sees an error for wrong credentials or an admin account |
| Register | Creates a client account (name, username, password) |
| Catalog | Searches by name, filters by category, pulls down to refresh, taps a product |
| Product detail | Sees photo, price, stock, delivery estimate and description; taps *Pesan Sekarang* |
| Create order | Chooses quantity, courier and address (prefilled from the last order) and sees the total; then a confirmation with order number and estimated arrival |
| AI assistant | Types a need or taps an example; gets a short answer and up to 3 product cards with reasons; taps a card to open the product |
| My orders | Sees every order with its status badge, a 5-step progress bar, items, total and estimated arrival |
| Account | Sees their name and the connected server; logs out |

---

## Section 8 — Task Breakdown & Progress Log

| Name | Student ID | Role in team |
|---|---|---|
| Bill Gates Padma Thang | 01881250023 | |
| Jonathan Elbert Tjandra | 01881250017 | |
| Hari Nyo | 01881250015 | |
| Villbert Wizley | 01881250035 | |

| Task | Owner | Target | Status |
|---|---|---|---|
| Build web app with hardcoded data | | Week 7 | Done |
| Deploy web app to GitHub Pages (old repo, WebDevProject) | | Week 7 | Done |
| Design database tables | | Week 9 | Done |
| Build Express backend + auth | | Week 10 | Done |
| Push code to the new GitHub repository | | Week 10 | Done |
| Deploy web app from the new repo (`npm run deploy`) | | Week 10 | Done |
| ER diagram + API section in the design document | | Week 10 | Done |
| Connect web app to the backend | | Week 11 | Done |
| Plan the AI feature (product recommendations with an AI API) | | Week 11 | Done |
| Build mobile app screens (React Native + Expo) | | Week 12 | Done |
| Connect mobile app to the backend | | Week 13 | Done: `mobile-app/.env.example` points to the Railway backend |
| Deploy the backend | | Week 13 | Done on Railway (volume at `/data`, Node 22); `npm run smoke` passes on the live server |
| Rebuild the web app with the deployed backend URL | | Week 13 | Done: `web-admin/.env.production` + `npm run deploy` |
| Integrate the AI feature | | Week 14 | Done in code (backend + mobile); needs `OPENROUTER_API_KEY` on the server |
| Final testing and demo prep | | Week 15 | In progress: the automated API test (`npm run smoke`) passes on the local backend; testing on a phone, screenshots for Section 7 and a backup demo video are still to do |
| Client can cancel a pending order (UC-12) | | – | Not built: a *Should have* that was left out to finish the mobile app and AI feature first |
