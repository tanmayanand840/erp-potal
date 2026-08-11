# OpsFlow ERP + CRM

A full-stack operations portal for wholesale and distribution teams. Combines CRM, product catalogue, inventory tracking, stock movement audit, and sales challan lifecycle — with role-based access and invoice PDF generation.

**Live demo:** add your deployed URLs here after deployment.

---

## Table of contents

1. [Tech stack](#1-tech-stack)
2. [Features](#2-features)
3. [Architecture](#3-architecture)
4. [Database schema](#4-database-schema)
5. [API reference](#5-api-reference)
6. [Roles and permissions](#6-roles-and-permissions)
7. [Local development setup](#7-local-development-setup)
8. [Environment variables](#8-environment-variables)
9. [Docker setup](#9-docker-setup)
10. [Deployment — Option A: Vercel + Render + Neon (recommended, free)](#10-deployment--option-a-vercel--render--neon-recommended-free)
11. [Deployment — Option B: Docker on a VPS](#11-deployment--option-b-docker-on-a-vps)
12. [Deployment — Option C: Railway (single platform)](#12-deployment--option-c-railway-single-platform)
13. [Demo credentials](#13-demo-credentials)
14. [Running tests](#14-running-tests)
15. [Scripts reference](#15-scripts-reference)
16. [Production checklist](#16-production-checklist)
17. [Known limitations](#17-known-limitations)

---

## 1. Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router, Axios, Framer Motion |
| Backend | Node.js 20, Express 5, TypeScript, Prisma ORM |
| Database | PostgreSQL 16 |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Validation | Zod |
| PDF | PDFKit |
| Security | helmet, cors, express-rate-limit |
| Testing | Vitest |
| Container | Docker, Nginx |

---

## 2. Features

- **Authentication** — JWT login with role-based access (Admin, Sales, Warehouse, Accounts)
- **Customer CRM** — full customer lifecycle: Lead → Active → Inactive, follow-up timeline, notes
- **Product catalogue** — SKU management, unit pricing, warehouse location
- **Inventory** — live stock levels, low-stock alerts, stock bar visualisation
- **Stock movements** — full audit log of every IN/OUT transaction
- **Sales challans** — Draft → Confirm (atomic stock deduction) → Cancelled state machine
- **Invoice PDF** — download a professional invoice PDF for any confirmed challan
- **Dashboard** — KPI cards, recent challans, low-stock alerts, upcoming follow-ups

---

## 3. Architecture

```
Browser
  │
  ├── React SPA (Vite build, served by Nginx)
  │     └── /api/* → proxy → Express backend
  │
  └── Express API (Node.js)
        ├── JWT authentication middleware
        ├── Role-based authorization middleware
        ├── Zod validation
        ├── Prisma ORM
        │     └── PostgreSQL (Neon / managed / local)
        └── PDFKit (invoice generation, read-only)
```

**Key invariants:**

- Challan confirmation runs inside a `Serializable` Prisma transaction — stock is validated and decremented atomically.
- Draft challans never touch inventory.
- ChallanItem stores price/name/SKU snapshots at creation time — invoice PDFs always reflect historical data, not current product prices.
- Invoice generation is completely read-only — it never mutates the database.

---

## 4. Database schema

| Model | Key fields |
|---|---|
| `User` | id, name, email (unique), passwordHash, role |
| `Customer` | id, name, mobile, businessName, gstNumber, customerType, address, status, followUpDate, notes |
| `FollowUp` | id, customerId (FK), note, followUpDate, createdById (FK) |
| `Product` | id, name, sku (unique), category, unitPrice, currentStock, minimumStock, warehouse |
| `StockMovement` | id, productId (FK), quantity, type (IN/OUT), reason, createdById (FK) |
| `Challan` | id, challanNumber (unique), customerId (FK), totalQuantity, status (DRAFT/CONFIRMED/CANCELLED), createdById (FK) |
| `ChallanItem` | id, challanId (FK), productId (FK), productNameSnapshot, skuSnapshot, unitPriceSnapshot, quantity |

---

## 5. API reference

All responses use the shape `{ success: true, data: ... }` or `{ success: false, message, code }`.

All routes except `POST /api/auth/login` require `Authorization: Bearer <token>`.

| Method | Route | Auth | Roles | Description |
|---|---|---|---|---|
| POST | `/api/auth/login` | No | — | Login, returns JWT |
| GET | `/api/dashboard` | Yes | All | KPI summary |
| GET | `/api/customers` | Yes | All | List customers (search, status filter, pagination) |
| POST | `/api/customers` | Yes | Admin, Sales, Accounts | Create customer |
| GET | `/api/customers/:id` | Yes | All | Get customer with follow-ups and recent challans |
| PUT | `/api/customers/:id` | Yes | Admin, Sales, Accounts | Update customer (partial) |
| GET | `/api/customers/:id/followups` | Yes | All | List follow-ups |
| POST | `/api/customers/:id/followups` | Yes | Admin, Sales, Accounts | Add follow-up |
| GET | `/api/products` | Yes | All | List products (search, pagination) |
| POST | `/api/products` | Yes | Admin, Warehouse | Create product |
| GET | `/api/products/:id` | Yes | All | Get product |
| PUT | `/api/products/:id` | Yes | Admin, Warehouse | Update product (partial) |
| GET | `/api/inventory` | Yes | Admin, Warehouse | All products with stock status |
| GET | `/api/inventory/movements` | Yes | Admin, Warehouse | Stock movement log (pagination) |
| GET | `/api/challans` | Yes | All | List challans (pagination) |
| POST | `/api/challans` | Yes | Admin, Sales, Accounts | Create draft challan |
| GET | `/api/challans/:id` | Yes | All | Get challan with items |
| PUT | `/api/challans/:id/confirm` | Yes | Admin, Sales, Accounts | Confirm challan — deducts stock atomically |
| PUT | `/api/challans/:id/cancel` | Yes | Admin, Sales, Accounts | Cancel draft challan |
| GET | `/api/challans/:id/invoice` | Yes | All | Download invoice PDF (CONFIRMED only) |
| GET | `/api/users` | Yes | Admin | List all users |

A full Postman collection is in `postman/mini-erp-crm.postman_collection.json`.

---

## 6. Roles and permissions

| Module | Admin | Sales | Accounts | Warehouse |
|---|:---:|:---:|:---:|:---:|
| Dashboard | ✓ | ✓ | ✓ | ✓ |
| View customers | ✓ | ✓ | ✓ | — |
| Create / edit customers | ✓ | ✓ | ✓ | — |
| Add follow-ups | ✓ | ✓ | ✓ | — |
| View products | ✓ | ✓ | ✓ | ✓ |
| Create / edit products | ✓ | — | — | ✓ |
| View inventory | ✓ | — | — | ✓ |
| View stock movements | ✓ | — | — | ✓ |
| Challans (create / confirm / cancel) | ✓ | ✓ | ✓ | — |
| Download invoice PDF | ✓ | ✓ | ✓ | ✓ |
| Users list | ✓ | — | — | — |

---

## 7. Local development setup

### Prerequisites

- Node.js 20+
- npm 10+
- Docker Desktop (for local PostgreSQL)
- Git

### Steps

```bash
# 1. Clone
git clone https://github.com/your-username/mini-erp-crm.git
cd mini-erp-crm

# 2. Start local PostgreSQL only
docker compose up -d db

# 3. Install all workspace dependencies
npm install

# 4. Configure backend
cp backend/.env.example backend/.env
# Edit backend/.env — set DATABASE_URL, JWT_SECRET, PORT, FRONTEND_URL

# 5. Configure frontend
cp frontend/.env.example frontend/.env
# VITE_API_URL=http://localhost:4000/api  (already the default)

# 6. Run database migration and seed demo data
npm run prisma:migrate -w backend -- --name init
npm run seed -w backend

# 7. Start both servers
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000/api

---

## 8. Environment variables

### Backend — `backend/.env`

| Variable | Required | Description | Example |
|---|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string (Prisma format) | `postgresql://user:pass@host:5432/dbname?schema=public` |
| `JWT_SECRET` | Yes | Long random string for signing auth tokens | `openssl rand -hex 32` |
| `PORT` | Yes | API server port | `4000` |
| `FRONTEND_URL` | Yes | Comma-separated allowed CORS origins | `https://myapp.vercel.app` |

### Frontend — `frontend/.env`

| Variable | Required | Description | Example |
|---|---|---|---|
| `VITE_API_URL` | Yes | Base URL for API calls | `https://myapi.onrender.com/api` |

> When using Docker Compose the frontend Nginx proxies `/api` to the backend internally, so `VITE_API_URL` is built as `/api` (relative) — no change needed.

---

## 9. Docker setup

The full stack (frontend + backend + PostgreSQL) runs with a single command.

```bash
# Build and start everything
docker compose up --build -d

# Seed demo data (first run only)
docker compose exec backend node dist/prisma/seed.js

# View logs
docker compose logs -f

# Stop
docker compose down

# Stop and wipe database volume
docker compose down -v
```

App is available at **http://localhost**.

Nginx serves the React build and proxies all `/api/*` requests to the backend container. The backend automatically runs `prisma migrate deploy` on startup.

For non-local environments, copy `.env.docker.example` to `.env` and set a real `JWT_SECRET` before running compose:

```bash
cp .env.docker.example .env
# Edit .env — set JWT_SECRET to a long random value
docker compose --env-file .env up --build -d
```

---

## 10. Deployment — Option A: Vercel + Render + Neon (recommended, free)

This is the fastest path. Database (Neon) is already supported; you only deploy frontend and backend.

### A1. Generate a JWT secret

Run this once locally and save the output:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### A2. Deploy backend on Render

1. Go to [render.com](https://render.com) → **New → Web Service**
2. Connect your GitHub repository
3. Set the following in the Render dashboard:

| Setting | Value |
|---|---|
| Root Directory | `backend` |
| Runtime | Node |
| Build Command | `npm install && npm run build` |
| Start Command | `npx prisma migrate deploy && node dist/src/server.js` |

4. Add environment variables:

| Key | Value |
|---|---|
| `DATABASE_URL` | Your Neon connection string |
| `JWT_SECRET` | The random hex string from step A1 |
| `PORT` | `4000` |
| `FRONTEND_URL` | Fill in after deploying frontend (e.g. `https://opsflow.vercel.app`) |

5. Click **Deploy**. Render provides a URL like `https://opsflow-api.onrender.com`.

### A3. Deploy frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project** → import your repo
2. Set the following:

| Setting | Value |
|---|---|
| Root Directory | `frontend` |
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |

3. Add environment variable:

| Key | Value |
|---|---|
| `VITE_API_URL` | `https://opsflow-api.onrender.com/api` |

4. Click **Deploy**. Vercel provides a URL like `https://opsflow.vercel.app`.

### A4. Update CORS on Render

Go back to Render → your backend service → Environment → update `FRONTEND_URL` to your Vercel URL → **Save Changes** (triggers a redeploy automatically).

### A5. Seed the database

If not already seeded, run this from your local machine (your `backend/.env` already points to Neon):

```bash
cd backend
npx tsx prisma/seed.ts
```

Done. Your app is live.

---

## 11. Deployment — Option B: Docker on a VPS

Best for full control — everything runs on one server (DigitalOcean, Hetzner, AWS EC2, etc.).

### On your server

```bash
# 1. Install Docker and Docker Compose
# Ubuntu/Debian:
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER && newgrp docker

# 2. Clone the repository
git clone https://github.com/your-username/mini-erp-crm.git
cd mini-erp-crm

# 3. Create env file
cp .env.docker.example .env
```

Edit `.env`:

```env
DATABASE_URL=postgresql://erp:erp@db:5432/mini_erp?schema=public
JWT_SECRET=<your-long-random-secret>
PORT=4000
FRONTEND_URL=http://<YOUR_SERVER_IP>,https://<YOUR_DOMAIN>
```

```bash
# 4. Build and start all services
docker compose up --build -d

# 5. Seed demo data (first run only)
docker compose exec backend node dist/prisma/seed.js

# 6. Verify everything is running
docker compose ps
docker compose logs backend
```

App is live at `http://YOUR_SERVER_IP`.

### Adding HTTPS with Let's Encrypt (optional)

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain certificate (replace with your domain)
sudo certbot --nginx -d yourdomain.com

# Certbot auto-renews — verify with:
sudo certbot renew --dry-run
```

### Updating to a new version

```bash
git pull
docker compose up --build -d
```

---

## 12. Deployment — Option C: Railway (single platform)

Railway hosts both backend and database on one dashboard.

1. Go to [railway.app](https://railway.app) → **New Project → Deploy from GitHub repo**
2. Railway detects Node.js automatically
3. Add a **PostgreSQL** service from the Railway plugin marketplace
4. Set environment variables on the backend service (same as Option A — `DATABASE_URL` comes from Railway's Postgres plugin auto-populated variable)
5. Set **Start Command** to: `npx prisma migrate deploy && node dist/src/server.js`
6. Deploy frontend separately on Vercel (same as Option A step A3) pointing `VITE_API_URL` at your Railway backend URL

---

## 13. Demo credentials

All demo users share the same password.

| Email | Role | Access |
|---|---|---|
| `admin@erp.com` | Admin | Full access |
| `sales@erp.com` | Sales | CRM + Challans |
| `warehouse@erp.com` | Warehouse | Products + Inventory |
| `accounts@erp.com` | Accounts | CRM + Challans |

**Password:** `Demo@123`

---

## 14. Running tests

```bash
# Run all backend tests
npm run test

# Run from backend directory
cd backend && npm run test
```

Current test suite: `tests/auth.test.ts`, `tests/invoice.test.ts`

```
Test Files  2 passed (2)
     Tests  17 passed (17)
```

---

## 15. Scripts reference

### Root workspace

| Script | Command | Description |
|---|---|---|
| `dev` | `npm run dev` | Start backend + frontend in watch mode (concurrently) |
| `build` | `npm run build` | Build backend then frontend for production |
| `test` | `npm run test` | Run backend test suite |

### Backend (`npm run <script> -w backend`)

| Script | Description |
|---|---|
| `dev` | Start API with tsx watcher |
| `build` | Compile TypeScript to `dist/` |
| `start` | Run compiled production server |
| `seed` | Seed demo users, customers, products |
| `prisma:migrate` | Create and apply a new migration (dev only) |
| `prisma:generate` | Regenerate Prisma client |
| `test` | Run Vitest |
| `lint` | ESLint |
| `format` | Prettier format |

### Frontend (`npm run <script> -w frontend`)

| Script | Description |
|---|---|
| `dev` | Start Vite dev server |
| `build` | TypeScript check + production bundle to `dist/` |
| `lint` | ESLint |
| `format` | Prettier format |

---

## 16. Production checklist

Before every release:

- [ ] `npm run test` — all tests pass
- [ ] `npm run build` — clean TypeScript compile, no errors
- [ ] `JWT_SECRET` is a long random secret (not the example value)
- [ ] `DATABASE_URL` points to the production database
- [ ] `FRONTEND_URL` matches the exact deployed frontend origin (CORS)
- [ ] `VITE_API_URL` is set to the production backend URL
- [ ] Run `prisma migrate deploy` on the production database before starting the new backend
- [ ] Verify login flow works end-to-end after deployment
- [ ] Verify challan confirm flow (stock deduction) works after deployment
- [ ] Verify invoice PDF download works for a confirmed challan

---

## 17. Known limitations

- Users are seeded only — there is no UI to create or manage application users.
- No email notifications for follow-ups.
- No inbound stock (Purchase Order / GRN) workflow — stock IN is created manually or via seeding.
- Single-currency support (INR) with no tax/GST calculation in invoices.
- No pagination UI controls — results are limited to the default page size from the API.
- Render free tier spins down after inactivity — first request after idle may take 30–60 seconds to wake.
