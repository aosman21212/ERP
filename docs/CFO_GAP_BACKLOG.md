# CFO gap backlog

Arabic version: [docs/ar/CFO_GAP_BACKLOG.md](ar/CFO_GAP_BACKLOG.md)

Prioritized product work to move rows in [CFO_TEST_MATRIX.md](./CFO_TEST_MATRIX.md) from **Gap** / **Partial** to **Pass**.

## P0 — Control and accuracy

| # | Feature | Matrix IDs | Acceptance criteria |
|---|---------|------------|---------------------|
| P0-1 | Credit limit enforcement | AR-03, AR-02 | Block SO confirm and invoice post when open AR + exposure exceeds `Partner.creditLimit` (> 0) |
| P0-2 | Accounting periods | GL-04, GL-05, CLOSE-01 | Monthly periods OPEN/CLOSED; posting blocked in CLOSED; close/reopen logged |
| P0-3 | Budget vs actual | BUD-02, BUD-03 | `GET /api/reports/budget-vs-actual?budgetId=`; UI report page |
| P0-4 | Audit trail (lite) | TAX-04, GL-05, CTRL-* | `audit_events` table; GET `/api/audit-events`; log close/reopen, post, pay, reset |

## P1 — AP/AR depth

| # | Feature | Matrix IDs | Acceptance criteria |
|---|---------|------------|---------------------|
| P1-1 | GRN + 2.5-way match | AP-01, AP-02 | Goods receipt qty; bill vs PO tolerance |
| P1-2 | Approval thresholds | AP-07, CTRL-03 | Bills/invoices over limit require ACCOUNTANT confirm |
| P1-3 | Bad debt write-off | AR-04 | Wizard or template JE from open AR |
| P1-4 | Dunning | AR-05 | Overdue list + follow-up level actions |

## P2 — Treasury and reporting

| # | Feature | Matrix IDs |
|---|---------|------------|
| P2-1 | Cash position dashboard | CASH-02 |
| P2-2 | Report date filters | RPT-06, RPT-07 |
| P2-3 | CSV export | RPT-04 |
| P2-4 | Asset disposal | FA-03, FA-04 |

## P3 — Enterprise

Multi-currency FX, intercompany, consolidation, WHT, rolling forecast, load/backup suite (PERF-01–03).

## Automation linkage

| Script ID | Depends on |
|-----------|------------|
| CFO-AR-03 | P0-1 (expect 400 when over limit) |
| CFO-GL-05 | P0-2 (post in closed period fails) |
| CFO-AUD-01 | P0-4 (audit events after close) |
| CFO-BUD-01 | P0-3 (budget vs actual lines) |

Run: `cd frontend && npm run test:cfo`
