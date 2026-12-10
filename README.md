# Indian Car Booking Management System (MERN)

A complete, production-structured car rental platform for the Indian market with three independent
portals — **Customer**, **Admin** and **Super Admin** — built on MongoDB, Express.js, React (Vite)
and Node.js.

Customers buy brand-new cars from 132 on-sale models with a server-calculated on-road price and an
official showroom link for every brand, rent from the 136-car fleet with live availability, pre-book
upcoming launches and pay by cash, UPI or Razorpay. Admins manage
the fleet, bookings, customers and reports. The Super Admin controls users, admins, permissions,
payments, settings and the audit trail.

---

## Table of contents

1. [Demo accounts](#demo-accounts)
2. [Feature overview](#feature-overview)
3. [Tech stack](#tech-stack)
4. [Folder structure](#folder-structure)
5. [Prerequisites](#prerequisites)
6. [Installation](#installation)
7. [Environment variables](#environment-variables)
8. [Database seeding](#database-seeding)
9. [Creating the first Super Admin securely](#creating-the-first-super-admin-securely)
10. [Running the app (VS Code, separate terminals)](#running-the-app-vs-code-separate-terminals)
11. [Production build](#production-build)
12. [Deployment](#deployment)
13. [API reference](#api-reference)
14. [Business rules](#business-rules)
15. [Security implementation](#security-implementation)
16. [npm scripts](#npm-scripts)
17. [Troubleshooting](#troubleshooting)
18. [Project notes](#project-notes)

---

## Demo accounts

Created by the seed script **for local development only**. They are never bundled into the frontend;
change or delete them before sharing or deploying the project.

| Role | Email | Password | Sign-in page |
| --- | --- | --- | --- |
| Customer | `rahul.sharma@example.com` | `User@123` | `/login` |
| Admin | `admin@indiancarbooking.in` | `Admin@123` | `/admin/login` |
| Super Admin | `superadmin@indiancarbooking.in` | `Super@123` | `/superadmin/login` |
| Showroom owner (Hyundai, Delhi) | `showroom.delhi@indiancarbooking.in` | `Showroom@123` | `/admin/login` |
| Showroom owner (Tata, Bengaluru) | `showroom.bengaluru@indiancarbooking.in` | `Showroom@123` | `/admin/login` |

Seed values can be overridden with the `SEED_*` variables in `server/.env`.

---

## Feature overview

### Customer module

- Registration with Indian mobile validation, duplicate-email protection and bcrypt hashing.
- Login, forgot/reset password, HTTP-only cookie session, logout, protected routes.
- Dashboard: total, active, pending, completed and cancelled bookings plus pre-bookings and recent history.
- Car catalogue with filters (brand, body type, fuel, transmission, seats, price, year, availability),
  sorting, pagination and search.
- Car details: gallery, variants, specifications, features, deposit and availability.
- Booking form with pickup/return dates and times, locations, licence details, live availability check
  and an itemised price breakdown (rental + add-ons + refundable deposit).
- Overlapping/double bookings are rejected by the server.
- Upcoming-car pre-booking with status tracking and policy-based cancellation.
- Booking history, printable receipt, notifications and profile management (address, password).
- Buy a new car: catalogue with brand, body type, fuel and rupee-budget filters sorted by ex-showroom
  price, colour/variant selection, delivery state and city, and a live server-calculated on-road quote
  (ex-showroom + RTO + insurance + accessories + handling).
- New-car orders with status tracking, expected delivery date and cancellation before allocation.
- Official showroom directory: every brand links to the manufacturer's official website so customers can
  book a test drive or find the nearest dealer.

### Admin module

- Separate admin login and JWT role verification; per-admin permission flags.
- Dashboard KPIs, revenue and booking charts, pending approvals badge.
- Brand CRUD (logo upload), guarded deletion when a brand is still referenced.
- Car CRUD with up to six images, variants, rental price, deposit, specifications, availability and
  discontinued status.
- Upcoming-car CRUD, open/close pre-booking, customer lists, approve/reject and conversion of an
  approved pre-booking into a normal booking.
- Booking management with validated status transitions, payment recording and receipts.
- New-car sales orders: search and filter, confirm, allocate, mark delivered or cancel, set the expected
  delivery date and internal notes; the customer is notified on every change. Platform admins see every
  order; showroom owners only see the orders routed to their own business.
- Showroom management: create dealerships, assign one owner admin account per showroom, verify or
  deactivate a showroom.
- Customer search, details, booking history, activate/deactivate.
- Reports: daily, weekly, monthly, revenue, availability, popular cars, pre-bookings, customers.

### Showroom owner module (multi-dealer)

One platform can host many independent dealer businesses. A super admin creates a showroom (brand, city,
state, contact details, services) and links an owner admin account to it. That owner signs in at
`/admin/login` and gets a scoped console instead of the platform console:

- Showroom dashboard with only their own sales orders, booking value and delivered value.
- Sales order queue where they confirm, allocate, deliver or cancel their own orders; orders belonging
  to another showroom are rejected with `403` even when the id is guessed.
- Business profile editor for contact details, address, opening hours, services and description; the
  changes appear immediately on the public showroom directory.
- Public directory listing with search by showroom, brand or city, phone links and model links.
- Customers choose a preferred showroom on the buy page; the server verifies the showroom is active and
  sells that brand, and falls back to the nearest showroom in the delivery state when none is chosen.

### Super Admin module

- Separate login, full-system dashboard (users, admins, cars, bookings, pre-bookings, revenue,
  pending approvals, recent activity).
- User management: create, edit, activate/deactivate, delete (blocked when booking history exists so
  records are never orphaned), booking history.
- Admin management: create, edit, permission assignment, activate/deactivate, password reset, delete.
- Full access to brands, models, variants, upcoming cars, bookings, pre-bookings and payments through
  the same permission-guarded endpoints used by admins.
- System settings: site name, logo, contact details, booking/cancellation policies, deposit,
  add-on pricing, notification switches.
- Analytics and reports, and an immutable activity log of admin and super-admin actions.

### Public website

Home, About, All Cars, Car Details, Buy a Car, Buy Car Details, Official Showrooms, Upcoming Cars, FAQ,
Contact (opens the user's mail client with a pre-filled message — no fake backend), Login, Register,
Forgot/Reset Password, 404.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 5, React Router 6, Axios, Bootstrap 5.3, Bootstrap Icons, React Toastify, Framer Motion, GSAP, Chart.js (react-chartjs-2), Swiper |
| Backend | Node.js, Express 4, JWT, bcryptjs, express-validator, cookie-parser, dotenv, CORS, Helmet, Morgan, express-rate-limit, Multer 2 |
| Database | MongoDB with Mongoose 8 (local server or Atlas) |
| Payments | Cash on pickup/return, UPI (admin confirmed), Razorpay Orders + signature verification |

---

## Folder structure

```
MERN Project/
├── client/                     # React + Vite frontend
│   ├── index.html
│   ├── vite.config.js          # dev proxy /api, /uploads, /static → :5000
│   └── src/
│       ├── main.jsx  App.jsx
│       ├── api/                # axios instance + error helper
│       ├── components/         # Navbar, Footer, CarCard, charts, tables, modals…
│       ├── context/            # AuthContext
│       ├── hooks/
│       ├── layouts/            # Public, Dashboard, Admin, SuperAdmin, Auth layouts
│       ├── pages/
│       │   ├── public/  user/  admin/  superadmin/
│       ├── routes/             # ProtectedRoute + role guards
│       ├── services/           # typed API wrappers per resource
│       ├── styles/             # black / white / gold design system
│       └── utils/              # currency, dates, formatting
├── server/                     # Express REST API
│   ├── server.js               # bootstrap, security, routes, static, SPA fallback
│   ├── config/db.js
│   ├── controllers/            # 13 controllers
│   ├── middleware/             # auth, error, validate, upload, sanitize, rate limit, CSRF
│   ├── models/                 # 12 Mongoose models
│   ├── routes/                 # 14 route modules
│   ├── services/reportService.js
│   ├── utils/                  # constants, pricing, helpers, token
│   ├── seeders/                # seed.js, carsData.js, createSuperAdmin.js
│   ├── public/cars/            # locally generated car photography
│   └── uploads/                # runtime uploads (created automatically)
├── .vscode/launch.json         # API + browser debug configurations
├── .env.example
├── package.json                # root helper scripts (install-all, seed, dev, build)
└── README.md
```

---

## Prerequisites

- **Node.js 18+** (developed on Node 24) and npm 9+
- **MongoDB 6+** running locally as a service, or a MongoDB Atlas connection string
- Git and a code editor (VS Code recommended)
- Optional: Razorpay test account for online payments

Check your versions:

```bash
node -v
npm -v
mongod --version
```

Default local MongoDB URI: `mongodb://127.0.0.1:27017/indian_car_booking`
(On Windows, MongoDB usually runs as the service `MongoDB`; start it from *Services* or
`net start MongoDB` in an elevated prompt.)

---

## Installation

From the project root:

```bash
# 1. Install backend, frontend and root helper dependencies
npm run install-all
npm install

# 2. Create the backend environment file
cp .env.example server/.env        # Windows Git Bash
#   PowerShell: Copy-Item .env.example server\.env

# 3. Edit server/.env — at minimum set MONGODB_URI and a strong JWT_SECRET

# 4. Seed brands, cars, variants, upcoming models and demo accounts
npm run seed

# 5. Run both apps
npm run dev
```

Open **http://127.0.0.1:5173**. The API runs on **http://localhost:5000** and exposes a health check at
`/api/health`.

> When `client/dist` exists, the API also serves the built site at `http://localhost:5000`.

---

## Environment variables

All backend variables live in `server/.env` (copy of `.env.example`).

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | no | API port, default `5000` |
| `NODE_ENV` | no | `development` or `production` |
| `MONGODB_URI` | **yes** | Local URI or Atlas connection string (include the database name) |
| `JWT_SECRET` | **yes** | Long random string used to sign tokens |
| `JWT_EXPIRE` | no | Token lifetime, default `7d` |
| `CLIENT_URL` | no | Primary frontend origin used for links |
| `CLIENT_URLS` | **yes in production** | Comma-separated origins allowed by CORS and the origin check |
| `COOKIE_SECURE` | no | `true` when served over HTTPS (production) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | no | Enables online payments; without them the endpoint returns 503 |
| `SEED_USER_EMAIL` / `SEED_USER_PASSWORD` | no | Demo customer credentials for the seeder |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | no | Demo admin credentials for the seeder |
| `SEED_SUPERADMIN_EMAIL` / `SEED_SUPERADMIN_PASSWORD` | no | Demo super-admin credentials for the seeder |

Generate a strong secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The frontend needs no `.env` in development: Vite proxies `/api`, `/uploads` and `/static` to the API,
which keeps cookies first-party. In production the API can serve the built client from the same origin.

---

## Database seeding

```bash
npm run seed                 # idempotent: safe to re-run
npm run seed:destroy         # ⚠ deletes seeded collections, then re-seeds
```

The seeder loads:

- 25 Indian-market brands (Maruti Suzuki, Tata, Mahindra, Hyundai, Toyota, Kia, Honda, Renault,
  Nissan, Volkswagen, Skoda, MG, BYD, Citroën, Jeep, BMW, Mercedes-Benz, Audi, Volvo, Lexus, Porsche,
  Jaguar, Land Rover, Force Motors, Isuzu).
- **136 models** — 132 current and 4 discontinued — with specifications, features, prices and
  body-type photography.
- **408 variants** (Standard / Premium / Signature per model).
- **12 upcoming models** with launch windows, expected prices and pre-booking periods.
- Default system settings, plus demo customers, a demo admin, a demo super admin, bookings,
  pre-bookings, payments and notifications.

Variants and cars are upserted (not recreated), so re-seeding never breaks references from existing
bookings.

---

## Creating the first Super Admin securely

`server/seeders/createSuperAdmin.js` never hardcodes credentials and stores only a bcrypt hash.

Interactive:

```bash
cd server
npm run create-superadmin
```

Non-interactive (CI / first deploy):

```bash
cd server
npm run create-superadmin -- --name="Owner Name" --email="owner@yourdomain.in" --password="A-long-strong-password"
```

- Omit `--password` to have a cryptographically strong password generated and printed **once**.
- Re-running with the same email requires `--force=true` to reset that account's password.
- The script refuses emails already used by an admin or customer account, and logs the provisioning
  event to the activity log.

---

## Running the app (VS Code, separate terminals)

Open the project folder in VS Code and use two integrated terminals.

**Terminal 1 — backend**

```bash
cd server
npm install          # first time only
npm run dev          # nodemon, restarts on save
```

Expected output:

```
MongoDB connected: 127.0.0.1/indian_car_booking
API running on http://localhost:5000
```

Use `npm start` instead of `npm run dev` to run without nodemon.

**Terminal 2 — frontend**

```bash
cd client
npm install          # first time only
npm run dev
```

Expected output:

```
VITE v5.x  ready
➜  Local:   http://127.0.0.1:5173/
```

Open **http://127.0.0.1:5173**.

### Debugging in VS Code

`.vscode/launch.json` ships two configurations:

- **API: Express (nodemon)** — starts the backend with breakpoints enabled.
- **Web: Chrome (Vite must be running)** — launches Chrome against the dev server with source maps.

The compound **Full Stack (start Vite terminal first)** runs both: start `npm run dev` inside `client`
in a terminal, then press `F5` and choose the compound (or run the API config alone).

### Running everything with one command

```bash
npm install      # root helper dependencies (concurrently)
npm run dev      # API + Vite together, colour-coded output
```

### Useful URLs

| URL | Purpose |
| --- | --- |
| `http://127.0.0.1:5173` | Public website |
| `http://127.0.0.1:5173/admin/login` | Admin portal |
| `http://127.0.0.1:5173/superadmin/login` | Super Admin portal |
| `http://localhost:5000/api/health` | API health check |
| `http://localhost:5000/static/cars/suv.jpg` | Seeded car image |

---

## Production build

```bash
npm run build                  # builds client/dist
cd server
NODE_ENV=production npm start  # API + built site on :5000
```

Before going live:

1. `NODE_ENV=production`, `COOKIE_SECURE=true` and an HTTPS origin.
2. `JWT_SECRET` replaced with a strong random value; demo credentials removed or rotated.
3. `CLIENT_URLS` set to the exact public origin(s).
4. `MONGODB_URI` pointing at Atlas (or a backed-up production server).
5. Run the seeder only if you want the sample catalogue, then create the real Super Admin with
   `createSuperAdmin.js`.

---

## Deployment

### Option A — Single service (recommended)

One Node process serves the API, the built React app and the images. No CORS or cookie issues.

**MongoDB Atlas**

1. Create a free cluster and a database user.
2. Allow your host's IP (or `0.0.0.0/0` for a demo) in *Network Access*.
3. Copy the connection string and append the database name:
   `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/indian_car_booking`.

**Render / Railway / VPS**

| Setting | Value |
| --- | --- |
| Build command | `npm run install-all && npm run build` |
| Start command | `node server/server.js` |
| Environment | `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URLS=https://your-domain`, `COOKIE_SECURE=true` |
| Persistent disk | mount it for `server/uploads` if admins upload images |

Then run once in the host shell:

```bash
cd server && npm run seed          # optional sample catalogue
cd server && npm run create-superadmin -- --name="Owner" --email="owner@yourdomain.in"
```

**Nginx reverse proxy on a VPS**

```nginx
server {
  listen 80;
  server_name cars.example.in;

  location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Use Certbot for HTTPS, then set `COOKIE_SECURE=true`.

### Option B — Split hosting (static frontend + API)

Build `client/dist` and host it on Vercel, Netlify or S3, with **server-side rewrites** so `/api`,
`/uploads` and `/static` are proxied to the API. Rewrites keep the browser on one origin, so the
HTTP-only cookie stays first-party. Add the frontend origin to `CLIENT_URLS`.

`vercel.json`:

```json
{
  "rewrites": [
    { "source": "/api/(.*)", "destination": "https://your-api.onrender.com/api/$1" },
    { "source": "/uploads/(.*)", "destination": "https://your-api.onrender.com/uploads/$1" },
    { "source": "/static/(.*)", "destination": "https://your-api.onrender.com/static/$1" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

`netlify.toml`:

```toml
[[redirects]]
  from = "/api/*"
  to = "https://your-api.onrender.com/api/:splat"
  status = 200

[[redirects]]
  from = "/uploads/*"
  to = "https://your-api.onrender.com/uploads/:splat"
  status = 200

[[redirects]]
  from = "/static/*"
  to = "https://your-api.onrender.com/static/:splat"
  status = 200

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

### Razorpay (optional)

1. Create a Razorpay account and copy the **test** key id/secret from *Settings → API Keys*.
2. Put them in `server/.env` as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (or in the host's secret
   manager) — never in frontend code.
3. Booking checkout then offers **Online (Razorpay)**; the server creates the order and verifies the
   payment signature with HMAC-SHA256 before marking it paid.
4. No card number, CVV, UPI PIN or banking password is ever stored or transmitted through this app.

---

## API reference

Base URL: `/api`. All responses are JSON (`{ success, ... }`). Authenticated routes accept the
HTTP-only `icb_token` cookie or `Authorization: Bearer <token>`.

### Authentication

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | public | Customer registration |
| POST | `/auth/login` | public | Customer login |
| POST | `/auth/admin/login` | public | Admin login (role verified) |
| POST | `/auth/superadmin/login` | public | Super Admin login (role verified) |
| POST | `/auth/logout` | any signed-in | Clears the cookie |
| GET | `/auth/me` | any signed-in | Current account |
| PUT | `/auth/profile` | any signed-in | Update profile/address |
| PUT | `/auth/change-password` | any signed-in | Change password |
| POST | `/auth/forgot-password` | public | Issues a reset token |
| POST | `/auth/reset-password/:token` | public | Sets a new password |

### Catalogue

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/cars` | public | Filter, search, sort, paginate models |
| GET | `/cars/meta` | public | Filter options |
| GET | `/cars/:id` | public | Details with brand + variants |
| POST | `/cars` | admin / superadmin | Create (multipart `images`, max 6) |
| PUT | `/cars/:id` | admin / superadmin | Update |
| PATCH | `/cars/:id/availability` | admin / superadmin | Availability / current-upcoming-discontinued |
| DELETE | `/cars/:id` | admin / superadmin | Delete |
| GET | `/brands` | public | Brands with model counts |
| POST / PUT / DELETE | `/brands`, `/brands/:id` | admin / superadmin | Brand CRUD (`logo` upload) |
| GET | `/variants?car=` | public | Variants for a car |
| POST / PUT / DELETE | `/variants`, `/variants/:id` | admin / superadmin | Variant CRUD |
| GET | `/upcoming-cars`, `/upcoming-cars/:id` | public | Upcoming models + live pre-booking state |
| POST / PUT / DELETE | `/upcoming-cars`, `/upcoming-cars/:id` | admin / superadmin | Upcoming CRUD |
| PATCH | `/upcoming-cars/:id/prebooking-status` | admin / superadmin | Open / close pre-booking |

`GET /cars` query parameters: `search`, `brand`, `bodyType`, `fuelType`, `transmission`,
`seatingCapacity`, `minPrice`, `maxPrice`, `manufacturingYear`, `availabilityStatus`, `status`
(`current` / `discontinued`), `sort`, `page`, `limit`.

### Bookings

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/bookings/check-availability` | signed-in | Availability + server price quote |
| POST | `/bookings` | customer | Create a booking request |
| GET | `/bookings/my-bookings` | signed-in | Own bookings + summary |
| GET | `/bookings` | admin / superadmin | All bookings with filters |
| GET | `/bookings/:id` | owner or staff | Booking details |
| GET | `/bookings/:id/receipt` | owner or staff | Printable HTML receipt |
| PUT | `/bookings/:id/status` | admin / superadmin | Validated status transition |
| PUT | `/bookings/:id/cancel` | customer | Cancel per policy |
| DELETE | `/bookings/:id` | admin / superadmin | Delete a record |

### Pre-bookings

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/pre-bookings` | customer | Request a pre-booking |
| GET | `/pre-bookings/my-requests` | signed-in | Own requests |
| GET | `/pre-bookings` | admin / superadmin | All requests |
| GET | `/pre-bookings/upcoming/:id/customers` | admin / superadmin | Customers for a model |
| PUT | `/pre-bookings/:id/status` | admin / superadmin | Approve / reject / cancel |
| PUT | `/pre-bookings/:id/cancel` | customer | Cancel own request |
| POST | `/pre-bookings/:id/convert` | admin / superadmin | Convert approved request into a booking |

### New car sales (buy a car)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/car-orders/meta` | public | States, colour palette and accessory packs |
| POST | `/car-orders/quote` | public | Server-calculated on-road price estimate |
| POST | `/car-orders` | customer | Place a new-car purchase order |
| GET | `/car-orders/my-orders` | customer | Own orders + summary |
| GET | `/car-orders` | admin / superadmin | All orders with filters |
| GET | `/car-orders/:id` | owner or staff | Order details |
| PUT | `/car-orders/:id/status` | admin / superadmin | Confirm → allocate → deliver, or cancel |
| PUT | `/car-orders/:id/cancel` | customer | Cancel before allocation |

`GET /cars` also accepts `forSale=true`, `minBudget`, `maxBudget` and `sort=budget-asc|budget-desc`
for the sales catalogue, and every car carries an `exShowroomPrice`, `colors` and `isForSale` flag.

### Showrooms (dealer network)

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/showrooms` | public | Directory with `brand`, `state`, `city`, `q` filters |
| GET | `/showrooms/meta` | public | Cities and states that have a partner showroom |
| GET | `/showrooms/:idOrSlug` | public | Showroom detail (contact email and owner are never exposed) |
| GET | `/showrooms/mine` | showroom owner | Own showroom, order summary and latest orders |
| PUT | `/showrooms/mine` | showroom owner | Update own business profile |
| GET | `/showrooms/admin/all` | superadmin | All showrooms, owner accounts and brands |
| POST / PUT / DELETE | `/showrooms`, `/showrooms/:id` | superadmin | Create, edit, deactivate or delete a showroom |

`POST /car-orders` and `POST /car-orders/quote` accept an optional `showroomId`. The server rejects a
showroom that is inactive or does not sell the selected car's brand.

### Payments

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/payments` | signed-in | Record cash / UPI / online payment |
| POST | `/payments/razorpay/order` | signed-in | Create Razorpay order |
| POST | `/payments/razorpay/verify` | signed-in | Verify signature and mark paid |
| GET | `/payments/my-payments` | signed-in | Own payments |
| GET | `/payments` | admin / superadmin | All transactions |
| PUT | `/payments/:id/status` | admin / superadmin | Confirm / fail / refund |

### Admin, Super Admin, settings & stats

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/admin/dashboard` | admin / superadmin | KPIs + charts |
| GET | `/admin/badge` | admin / superadmin | Pending approval counts |
| GET | `/admin/customers`, `/admin/customers/:id` | admin / superadmin | Customer list/details |
| PUT | `/admin/customers/:id/status` | admin / superadmin | Activate/deactivate |
| GET | `/admin/reports?type=` | admin / superadmin | Reports (see below) |
| GET | `/admin/brands-summary` | admin / superadmin | Fleet by brand |
| GET | `/superadmin/dashboard`, `/superadmin/overview` | superadmin | System KPIs |
| GET / POST / PUT | `/superadmin/users`, `/superadmin/users/:id` | superadmin | User management |
| PUT | `/superadmin/users/:id/status` | superadmin | Activate/deactivate |
| DELETE | `/superadmin/users/:id` | superadmin | Delete (blocked with booking history) |
| GET / POST / PUT | `/superadmin/admins`, `/superadmin/admins/:id` | superadmin | Admin management |
| PUT | `/superadmin/admins/:id/reset-password` | superadmin | Reset admin password |
| DELETE | `/superadmin/admins/:id` | superadmin | Delete admin |
| GET | `/superadmin/reports?type=` | superadmin | Reports + admin performance |
| GET | `/superadmin/activity-logs` | superadmin | Audit trail (filter + paginate) |
| GET / PUT | `/superadmin/settings` | superadmin | Read / update system settings |
| GET | `/notifications` | signed-in | Notifications |
| PUT | `/notifications/read-all`, `/notifications/:id/read` | signed-in | Mark read |
| DELETE | `/notifications/:id` | signed-in | Delete |
| GET | `/stats/home` | public | Home page counters and featured cars |
| GET | `/settings/public`, `/settings/meta` | public | Site settings, states and enums |
| GET | `/health` | public | Health probe |

Report `type` values: `daily`, `weekly`, `monthly`, `revenue`, `availability`, `popular`,
`prebooking`, `customer` (super admin additionally supports admin performance).

---

## Business rules

### New car on-road price (always calculated on the server)

```
exShowroom   = variant ex-showroom price, else the car's ex-showroom price
RTO          = exShowroom × state road-tax rate (6%–13%, default 9%)
insurance    = exShowroom × 3.5%                      // optional, on by default
accessories  = none ₹0 · basic ₹15,000 · premium ₹40,000
handling     = ₹6,500
onRoadPrice  = exShowroom + RTO + insurance + accessories + handling
bookingAmount= clamp(exShowroom × 1%, ₹11,000 … ₹1,00,000)
```

Order status flow: `Pending → Confirmed → Allocated → Delivered`, with `Cancelled` allowed before
allocation (and by the customer while the order is still `Pending`/`Confirmed`). No card or CVV data is
stored; online payment for an order is completed at the showroom.

### Rental pricing (always calculated on the server)

```
rentalDays   = ceil(returnDate − pickupDate)        // 1 … 60 days
rental       = rentalDays × pricePerDay             // variant price overrides car price
add-ons      = driver (₹800/day) + insurance (₹350/day), when selected
deposit      = car.securityDeposit (refundable)
total        = rental + add-ons + deposit
```

Amounts sent by the browser are ignored. Past pickup dates, missing licence numbers and ranges over
60 days are rejected.

### Availability & double-booking prevention

A booking blocks the car while its status is `Pending`, `Approved`, `Confirmed` or `Active`. A new
request is rejected with `409` when any blocking booking overlaps the requested window:

```
existing.pickupDate < requested.returnDate  AND  existing.returnDate > requested.pickupDate
```

`Cancelled`, `Rejected` and `Completed` bookings free the dates again.

### Booking status transitions

| From | Allowed next |
| --- | --- |
| Pending | Approved, Rejected, Cancelled |
| Approved | Confirmed, Cancelled |
| Confirmed | Active, Cancelled |
| Active | Completed, Cancelled |
| Completed / Cancelled / Rejected | terminal |

Any other transition returns `400`.

### Pre-bookings

- Requests are accepted only while the model's `preBookingStatus` is `Open` **and** the current date is
  inside its pre-booking window; the API exposes `isPreBookingLive` so the UI disables dead buttons.
- One active request per customer per model.
- Statuses: Pending → Approved / Rejected / Cancelled; approved requests can be converted.
- Conversion creates a normal booking (with the usual availability check) and marks the request
  `Converted`.

### Payments

- Methods: Cash on Pickup, Cash on Return, UPI, Online (Razorpay).
- Cash and UPI are recorded as `Pending` until an admin confirms them.
- Razorpay orders are verified server-side by HMAC signature before the payment becomes `Paid`.
- A booking becomes `Paid` when confirmed payments cover its total.

---

## Security implementation

- **Passwords**: bcrypt hashing with per-user salts; never returned by the API.
- **Sessions**: signed JWT in an HTTP-only, SameSite cookie (`icb_token`), with a Bearer fallback for
  API clients. Logout clears the cookie.
- **Authorization**: every protected route runs `protect` (verified JWT → correct collection →
  active account) plus `authorize(role)`; admin-only actions additionally require a permission flag.
  Super Admin bypasses individual permissions but still passes role checks.
- **Deactivated/blocked accounts** are rejected on every request (`403`).
- **Validation**: `express-validator` on auth, bookings, cars, variants, upcoming cars and admin
  accounts; Mongoose schema validation and indexes (unique email, brand+model, user+upcoming car).
- **NoSQL injection**: request bodies, params and query operators are sanitised (`$` keys, dotted
  paths, `__proto__`, `constructor` removed).
- **XSS**: React escapes output; Helmet sets security headers; HTML receipt escapes stored values.
- **CSRF**: state-changing requests that carry a browser `Origin`/`Referer` must match `CLIENT_URLS`.
- **Rate limiting**: 600 requests/15 min per IP on `/api`, 30/15 min on auth, 80/10 min on writes.
- **Uploads**: authenticated admins only; JPG/PNG/WEBP; 5 MB each, six files max; randomised filenames.
- **Pricing & double booking** are enforced in the API, not the browser.
- **Audit trail**: logins, car/brand changes, booking decisions, user activation and super-admin
  actions are written to `activitylogs`.
- **Secrets** live in `server/.env` (git-ignored); `.env.example` contains placeholders only.
- The frontend contains **no** admin credentials and no role decisions are trusted from the client.

---

## npm scripts

Root:

| Script | Description |
| --- | --- |
| `npm run install-all` | Install server and client dependencies |
| `npm run seed` | Seed the database |
| `npm run server` | Start the API (nodemon) |
| `npm run client` | Start Vite |
| `npm run dev` | Run API + client concurrently |
| `npm run build` | Build the client |

Server (`cd server`):

| Script | Description |
| --- | --- |
| `npm start` | Production API start |
| `npm run dev` | nodemon |
| `npm run seed` | Seed / update sample data |
| `npm run seed:destroy` | Wipe seeded collections and re-seed |
| `npm run create-superadmin` | Secure Super Admin provisioning |

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `MongoDB connection failed` | Start the MongoDB service or fix `MONGODB_URI`; Atlas needs your IP allow-listed |
| `EADDRINUSE :5000` | Stop the other process: `netstat -ano \| grep :5000` then `taskkill //F //PID <pid>` (Windows) or `lsof -ti:5000 \| xargs kill` |
| Login succeeds but the next request is `401` | Open the app on the same host you logged in on (`127.0.0.1` vs `localhost`); ensure `CLIENT_URLS` includes that origin |
| `Request blocked: untrusted origin` | Add the exact frontend origin to `CLIENT_URLS` |
| Images not loading | The API must be running; Vite proxies `/uploads` and `/static` |
| Online payment returns `503` | Razorpay keys are not configured; use cash/UPI or add the keys |
| `Invalid driving licence number` | Use a valid-format licence such as `MH1220110012345` |
| Empty catalogue | Run `npm run seed` |
| Build warning about a large chunk | Expected with Chart.js + Framer Motion; code-split later if needed |

Reset local data:

```bash
cd server
npm run seed:destroy
```

---

## Project notes

- Car photography in `server/public/cars/` was generated locally for this project, so no third-party
  image licence is involved. Replace any image from **Admin → Manage Cars** with a photo you have
  rights to; uploads are stored in `server/uploads`.
- Model names, specifications and prices are indicative Indian-market data for an academic project and
  should be verified before commercial use.
- Discontinued models are stored separately (`status: 'discontinued'`) and never shown as currently
  available; upcoming models live in their own collection and are excluded from booking until an admin
  creates them as current cars.
- Currency is INR (`₹`) and all 28 states + 8 union territories are supported in address and pickup
  forms.
- Contact messages open the visitor's mail client with a pre-filled message; no email service is
  bundled, so nothing silently fails.
- Built as an MCA final-year full-stack project, structured so new brands, models, variants, upcoming
  cars and rental prices can all be managed from the UI without touching source code.
