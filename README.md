# ERP (Odoo-like)

A modular ERP built with **Spring Boot + PostgreSQL** (backend), **Next.js** (frontend), fully orchestrated with **Docker Compose**. Covers **Sales**, **Purchase**, and **Accounting** modules with shared master data (Partners, Products, Taxes, Units of Measure) and JWT authentication.

## Stack

- Backend: Spring Boot 3, Java 21, Spring Data JPA, Spring Security (JWT), Flyway
- Database: PostgreSQL 16
- Frontend: Next.js (App Router, TypeScript), Tailwind CSS, TanStack Query
- Infra: Docker Compose

## Modules

| Module      | Features                                                                 |
|-------------|--------------------------------------------------------------------------|
| Auth        | JWT login, roles (`ADMIN`, `SALES`, `PURCHASE`, `ACCOUNTANT`)            |
| Master Data | Partners (customers/vendors), Products, Taxes, Units of Measure          |
| Accounting  | Chart of Accounts, Journals, Journal Entries (double-entry), Payments    |
| Sales       | Sale Orders -> confirm -> Customer Invoices -> post to Accounting        |
| Purchase    | Purchase Orders -> confirm -> Vendor Bills -> post to Accounting         |

## Run with Docker

```bash
docker compose up --build
```

Then open:

- Frontend: http://localhost:3000
- Backend API: http://localhost:8080/api
- PostgreSQL: `localhost:5432` (db `erp`, user `erp`, password `erp`)

### Default login

- Username: `admin`
- Password: `admin123`

(Configurable via `ERP_ADMIN_USERNAME` / `ERP_ADMIN_PASSWORD` env vars in `docker-compose.yml`.)

## Local development

### Backend

Requires JDK 21+ (a JDK 24 will also work). Build/run through Docker is recommended since Maven is bundled in the build image, but you can also run against a local Postgres:

```bash
cd backend
./mvnw spring-boot:run
```

### Frontend

For local frontend development (`npm run dev`), API calls are proxied through Next.js to `http://localhost:8080` by default.

```bash
cd frontend
npm install
npm run dev
```

## Project layout

```
erp/
├── docker-compose.yml
├── backend/            # Spring Boot API
│   ├── src/main/java/com/erp/...
│   └── src/main/resources/db/migration/  # Flyway SQL
└── frontend/           # Next.js app
    └── app/...
```

## How accounting posting works

When a Customer Invoice is posted, a balanced double-entry journal entry is created:

- Debit: Accounts Receivable (total)
- Credit: Sales Income (untaxed) + Tax Payable (tax)

Vendor Bills post the mirror entry (Debit Expense + Tax, Credit Accounts Payable). Payments post cash/bank vs. receivable/payable entries.

## Development / testing — reset data

To wipe business data without dropping the database:

1. Enable the dev reset API (`ERP_DEV_RESET_ENABLED=true` is set in `docker-compose.yml` for local Docker).
2. Log in as **admin**.
3. Open **Settings → Reset test data** (`/settings/danger-zone`).
4. Choose **Clear transactions** (keeps partners/products/config) or **Full demo reset** (also clears master data and re-seeds sample partners/products).
5. Type `DELETE` and confirm.

Preserved in all modes: admin login, roles, chart of accounts, journals, taxes, UoM, currencies.

**Nuclear option** (full database wipe + Flyway re-run):

```bash
docker compose down -v
docker compose up --build
```

Do not set `ERP_DEV_RESET_ENABLED=true` in production.

## Automated smoke test

Run the full API + page smoke test and end-to-end business flow (sale order → invoice → bill → payments → reports):

```bash
docker compose up -d
cd frontend
npm run test:smoke
```

Optional env vars: `ERP_BASE_URL` (default `http://localhost:3000`), `ERP_USER`, `ERP_PASS`.

Exit code **0** = all checks passed; **1** = one or more failures (CI-friendly).

## CFO acceptance tests

Validates GL controls, AP/AR flows, reporting tie-out, credit limits, period close, and role checks. See [docs/CFO_TEST_MATRIX.md](docs/CFO_TEST_MATRIX.md) and [docs/CFO_GAP_BACKLOG.md](docs/CFO_GAP_BACKLOG.md).

```bash
docker compose up -d
cd frontend
npm run test:cfo
```

Requires `ERP_DEV_RESET_ENABLED=true` and `ERP_DEV_TEST_USERS=true` in Docker for reset and `CFO-SEC-01` (users `sales` / `sales123`).

## CRUD acceptance tests

Exercises Create–Read–Update–Delete for every writable config resource, master data, accounting entities, and **draft** sales/purchase documents. See [docs/CFO_TEST_MATRIX.md](docs/CFO_TEST_MATRIX.md).

```bash
docker compose up -d
cd frontend
npm run test:crud
```

Requires `ERP_DEV_RESET_ENABLED=true`. Posted-document lifecycle stays in `test:smoke` / `test:cfo`.

## Languages

- Default UI language is English; switch **EN** / **العربية** from the sidebar footer.
- Arabic uses RTL layout; number and date formatting follow **ar-EG** (Arabic) and **en-US** (English).
- CFO UAT documentation in Arabic: [docs/ar/](docs/ar/) (`CFO_TEST_MATRIX.md`, `CFO_GAP_BACKLOG.md`).
- API error messages remain English in v1.
