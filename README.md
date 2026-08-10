# OpsFlow ERP CRM

OpsFlow is an internal operations portal for wholesale and distribution teams. It combines CRM workflows (customers and follow-ups), product management, inventory tracking, stock movement history, and sales challans.

## 1. Production overview

### Business-critical flow

`Customer -> Draft Challan -> Stock Validation -> Atomic Stock Reduction -> OUT Stock Movements -> Confirmed Challan`

Important behavior:

- Draft challans do not mutate inventory.
- Challan confirmation is transaction-protected in Prisma.
- Stock checks and reductions are atomic.
- A challan can be confirmed only from `DRAFT` state.

### Tech stack

- Frontend: React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Axios, Framer Motion
- Backend: Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, Zod, JWT, bcrypt

## 2. Repository structure

- `frontend/`: React application
- `backend/`: Express API and Prisma schema/migrations
- `postman/`: API collection for manual validation
- `docs/`: architecture notes
- `docker-compose.yml`: full Docker stack (frontend, backend, PostgreSQL)

## 3. Prerequisites

- Node.js 20+ and npm
- Docker Desktop (recommended for local PostgreSQL)
- Git

## 4. Environment configuration

### Backend

Copy `backend/.env.example` to `backend/.env` and set values.

| Variable       | Required | Description                                 |
| -------------- | -------- | ------------------------------------------- |
| `DATABASE_URL` | Yes      | PostgreSQL connection string used by Prisma |
| `JWT_SECRET`   | Yes      | Long random secret for signing auth tokens  |
| `PORT`         | Yes      | API port (default `4000`)                   |
| `FRONTEND_URL` | Yes      | Allowed CORS origin(s), comma-separated     |

### Frontend

Copy `frontend/.env.example` to `frontend/.env`.

| Variable       | Required | Description                                           |
| -------------- | -------- | ----------------------------------------------------- |
| `VITE_API_URL` | Yes      | Base API URL, for example `http://localhost:4000/api` |

## 5. Local setup (first run)

From the repository root:

1. Start PostgreSQL only (for local Node.js development):

```bash
docker compose up -d db
```

2. Install all workspace dependencies:

```bash
npm.cmd install
```

3. Configure environment files:

- `backend/.env`
- `frontend/.env`

4. Run migrations and seed demo data:

```bash
npm.cmd run prisma:migrate -w backend -- --name init
npm.cmd run seed -w backend
```

5. Start backend and frontend together:

```bash
npm.cmd run dev
```

6. Open the app:

- `http://localhost:5173`

## 6. Dockerized run (frontend + backend + database)

From the repository root:

1. Build and start all containers:

```bash
docker compose up --build -d
```

2. Seed demo data (first run only):

```bash
docker compose exec backend node dist/prisma/seed.js
```

3. Open the app:

- `http://localhost`

Useful commands:

```bash
docker compose logs -f
docker compose down
docker compose down -v
```

## 7. Demo users

Password for all demo users: `Demo@123`

- `admin@erp.com`
- `sales@erp.com`
- `warehouse@erp.com`
- `accounts@erp.com`

## 8. Scripts

### Root workspace

- `npm run dev`: run backend + frontend in development mode
- `npm run build`: build backend and frontend for production
- `npm run test`: run backend tests

### Backend workspace

- `npm run dev -w backend`: start API with watcher
- `npm run build -w backend`: compile backend
- `npm run start -w backend`: run compiled backend
- `npm run prisma:migrate -w backend`: create/apply migrations in dev
- `npm run seed -w backend`: seed demo data
- `npm run test -w backend`: run backend tests

### Frontend workspace

- `npm run dev -w frontend`: start Vite dev server
- `npm run build -w frontend`: typecheck + production bundle

## 9. API shape and security controls

### Response format

- Success: `{ success: true, data: ... }`
- Error: `{ success: false, message, code }`

### API groups

- `/api/auth`
- `/api/dashboard`
- `/api/customers`
- `/api/products`
- `/api/inventory`
- `/api/challans`
- `/api/users`

### Built-in safeguards

- `helmet` for security headers
- CORS origin allowlist via `FRONTEND_URL`
- Login route rate limiting (`/api/auth/login`)
- Input validation with Zod

## 10. Database and migration policy

- Keep Prisma migrations committed in `backend/prisma/migrations`.
- Use `prisma migrate dev` in local development.
- Use `prisma migrate deploy` in production releases.
- Apply migrations before serving new backend code.

## 11. Deployment guide

### Frontend (Vercel or static host)

- Build command: `npm run build -w frontend`
- Output directory: `frontend/dist`
- Required env: `VITE_API_URL`

### Backend (Render, Railway, Fly, VM, container)

- Build command: `npm run build -w backend`
- Start command: `npm run start -w backend`
- Required env:
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `FRONTEND_URL`
  - `PORT`
- Release step: `npx prisma migrate deploy --schema backend/prisma/schema.prisma`

### PostgreSQL

- Any managed PostgreSQL (Neon, Supabase, RDS, Cloud SQL, etc.) works with a standard connection URL.
- Ensure network access from backend runtime to database host.

### Docker Compose deployment notes

- Frontend is served by Nginx on port `80`.
- Nginx proxies `/api` traffic to backend (`backend:4000`).
- Backend is internal to the Docker network (not published to host by default).
- Backend runs `prisma migrate deploy` on startup.
- Set a secure `JWT_SECRET` in compose or environment-specific overrides before production usage.

## 12. Pre-release checklist

Before each production release:

1. `npm run test`
2. `npm run build`
3. Verify migration plan for this release
4. Confirm env vars in target environment
5. Validate login and challan confirmation flow in a staging environment

## 13. Operations and troubleshooting

### Common issues

- API fails at startup: check `JWT_SECRET` and `DATABASE_URL`.
- CORS errors: verify `FRONTEND_URL` includes deployed frontend origin.
- Login blocked unexpectedly: confirm rate limit was not exceeded.
- Migration errors: ensure target DB user has migration privileges.
- Docker stack cannot start backend: check `docker compose logs backend` for migration or DB connectivity errors.

### Useful local resets

- Re-seed data:

```bash
npm.cmd run seed -w backend
```

- Rebuild frontend:

```bash
npm.cmd run build -w frontend
```

- Rebuild Docker images:

```bash
docker compose build --no-cache
```

## 14. Validation resources

- Postman collection: `postman/mini-erp-crm.postman_collection.json`
- Architecture notes: `docs/architecture.md`

## 15. Current limitations

- Internal MVP scope with seeded users.
- No user-management UI for creating application users.
- Draft challan editing and inbound stock adjustment UX can be expanded further.
