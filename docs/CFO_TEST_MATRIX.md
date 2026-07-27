# CFO test matrix

Arabic version: [docs/ar/CFO_TEST_MATRIX.md](ar/CFO_TEST_MATRIX.md)

Manual UAT for finance accuracy, control, compliance, and reporting.  
**Repeatable setup:** Docker up → login `admin` / `admin123` → optional **Settings → Reset test data** (`/settings/danger-zone`).

**Status legend:** **Pass** = supported end-to-end | **Partial** = subset works | **Gap** = not implemented | **N/A** = out of scope for current product

**Automation:** IDs like `CFO-GL-01` run via `npm run test:cfo`. Full API CRUD (config, masterdata, accounting, draft docs) runs via `npm run test:crud` (IDs like `CRUD-CFG-payment-terms`). See [README](../README.md).

---

## 1. General Ledger and Chart of Accounts

| ID | Task | Status | Preconditions | Steps (UI / API) | Expected | Auto | Evidence |
|----|------|--------|---------------|------------------|----------|------|----------|
| GL-01 | Create/edit/deactivate GL accounts | Partial | Admin login | `/accounting/accounts` — create/edit; mark deprecated | Account saved; deprecated flag on list | — | Account code/name |
| GL-02 | Parent-child hierarchy roll-up | Gap | — | — | Parent totals include children | — | — |
| GL-03 | Post manual JE; debit = credit | Pass | COA + journals seeded | `/accounting` → manual entry OR `POST /api/journal-entries/manual` | Balanced posts; unbalanced rejected | CFO-GL-01, CFO-GL-02 | JE state POSTED |
| GL-04 | Multi-currency JE and FX revaluation | Gap | — | — | FX entries and reval | — | — |
| GL-05 | Close accounting period; block postings | Pass | P0 periods | `/accounting/fiscal-periods` — close period | Post in closed period fails | CFO-GL-05 | Period state CLOSED |
| GL-06 | Reopen closed period + audit | Pass | Closed period | Reopen API/UI | Period OPEN; audit event | CFO-AUD-01 | `/api/audit-events` |
| GL-07 | Trial balance ties to subledgers | Partial | Posted transactions | `/accounting/reports/trial-balance` | Debits = credits | CFO-GL-04, CFO-RPT-02 | TB total ~ 0 |
| GL-08 | Lock dates block posting | Pass | Set lock date | `/accounting/lock-dates` then post JE on/before lock | 400 error | CFO-GL-03 | Error message |

---

## 2. Accounts Payable

| ID | Task | Status | Preconditions | Steps | Expected | Auto | Evidence |
|----|------|--------|---------------|-------|----------|------|----------|
| AP-01 | Vendor, PO, receive, 3-way match | Partial | Vendor + product | `/purchase` → confirm → `/purchase/bills` | PO→bill works; no GRN/3-way | CFO-AP-01 | Bill POSTED |
| AP-02 | Partial match; over/under tolerance | Gap | — | — | Tolerance rules | — | — |
| AP-03 | Payment run (batch) + GL | Pass | Posted bill | `/accounting/batch-payments` | Batch CONFIRMED; payments | CFO-AP-02 | Batch state |
| AP-04 | Vendor credit note application | Pass | Posted bill | `/purchase/credit-notes` | CN posts and offsets AP | CFO-AP-03 | documentType |
| AP-05 | Aging 30/60/90 accuracy | Partial | Posted unpaid bills | `/accounting/reports/aged-payable` | Buckets present | CFO-AP-04 | Bucket amounts |
| AP-06 | Approval over threshold | Gap | — | — | Workflow before post | — | — |

---

## 3. Accounts Receivable

| ID | Task | Status | Preconditions | Steps | Expected | Auto | Evidence |
|----|------|--------|---------------|-------|----------|------|----------|
| AR-01 | Invoice + partial/full payment | Pass | Customer | `/sales` → invoice → post → pay | PAID / POSTED states | CFO-AR-01 | Invoice state |
| AR-02 | Credit limit enforcement | Pass | Partner limit set | Set low limit on customer; confirm SO | Block when over limit | CFO-AR-03 | 400 response |
| AR-03 | AR aging vs GL | Partial | Posted AR | `/accounting/reports/aged-receivable` | Buckets vs open invoices | CFO-AR-02 | Report JSON |
| AR-04 | Bad debt write-off | Gap | — | — | Write-off JE | — | — |
| AR-05 | Dunning / reminders | Gap | Follow-up levels config only | `/settings/follow-up-levels` | Letters/automation | — | — |

---

## 4. Cash and Bank Management

| ID | Task | Status | Steps | Expected | Auto |
|----|------|--------|-------|----------|------|
| CASH-01 | Bank recon: import, match | Partial | `/accounting/bank-reconciliation` — import CSV | Statement + lines | CFO-CASH-01 |
| CASH-02 | Multi-bank consolidated cash | Gap | — | Treasury dashboard | — |
| CASH-03 | Cash flow forecast | Gap | — | Forecast report | — |
| CASH-04 | Intercompany transfer / elimination | Partial | `/accounting/transfers` | Internal transfer JE | — |

---

## 5. Budgeting and Forecasting

| ID | Task | Status | Steps | Expected | Auto |
|----|------|--------|-------|----------|------|
| BUD-01 | Annual budget by account | Pass | `/accounting/budgets` — lines with accounts | Budget CONFIRMED | — |
| BUD-02 | Budget vs actual variance | Pass | `/accounting/reports/budget-vs-actual` | Planned vs actual per line | CFO-BUD-01 |
| BUD-03 | Budget lock / override | Gap | — | Block overspend | — |
| BUD-04 | Rolling forecast | Gap | — | — | — |

---

## 6. Fixed Assets

| ID | Task | Status | Steps | Expected | Auto |
|----|------|--------|-------|----------|------|
| FA-01 | Capitalize asset; depreciation schedule | Partial | `/accounting/assets` + asset model | Asset OPEN | — |
| FA-02 | Monthly depreciation posting | Pass | Run depreciate on asset | New JE | CFO-FA-01 |
| FA-03 | Disposal / gain-loss | Gap | — | — | — |
| FA-04 | Revaluation / impairment | Gap | — | — | — |

---

## 7. Financial Reporting and Consolidation

| ID | Task | Status | Steps | Expected | Auto |
|----|------|--------|-------|----------|------|
| RPT-01 | P&L, BS tie out | Pass | Reports after E2E flow | BS balanced | CFO-RPT-01 |
| RPT-02 | Multi-entity consolidation | Gap | — | — | — |
| RPT-03 | Drill-down to transactions | Partial | `/accounting/reports/general-ledger` | GL lines by account | — |
| RPT-04 | Export Excel/PDF | Gap | — | — | — |
| RPT-05 | MoM / YoY / budget compare | Gap | — | — | — |

---

## 8. Tax and Compliance

| ID | Task | Status | Steps | Expected | Auto |
|----|------|--------|-------|----------|------|
| TAX-01 | VAT on sales/purchase lines | Pass | Post invoice/bill with tax | Tax lines on JE | — |
| TAX-02 | Statutory tax return format | Partial | `/accounting/reports/tax-return` | Report lines | CFO-TAX-01 |
| TAX-03 | Withholding on vendor payments | Gap | — | — | — |
| TAX-04 | Immutable audit trail | Partial | Post/close/reset | Events in audit log | CFO-AUD-01 |

---

## 8b. Saudi Arabia localization / ZATCA Phase 1

| ID | Task | Status | Steps | Expected | Auto |
|----|------|--------|-------|----------|------|
| LOC-01 | List localization packages | Pass | `GET /api/localization/packages` | `generic` + `sa` | CFO-LOC-01 |
| LOC-02 | Apply SA package | Pass | `POST /api/localization/apply` `{code:"sa"}` | SAR, VAT 15%, Domestic/Export/Exempt FPs | CFO-LOC-02 |
| LOC-03 | Block package change after posted JE | Pass | Apply `sa` after any POSTED JE | HTTP 400 | CFO-LOC-03 |
| LOC-04 | ZATCA Phase 1 QR on SA invoice | Pass | Apply SA + company VAT; post invoice | `zatcaQrBase64` PNG data URL | CFO-LOC-04 |
| LOC-05 | QR when partner `einvoiceFormat=ZATCA` | Pass | Generic pack + partner ZATCA; post invoice | QR attached | CFO-LOC-05 |
| LOC-06 | No QR without SA or ZATCA partner | Pass | Generic pack; post invoice | QR absent | CFO-LOC-06 |
| LOC-07 | Export FP remaps VAT 15% → 0% | Pass | SA pack; SO with Export FP + VAT 15% | `amountTax` ≈ 0 | CFO-LOC-07 |

---

## 9. Cost Accounting / Cost Centers

| ID | Task | Status | Steps | Expected |
|----|------|--------|-------|----------|
| COST-01 | Overhead allocation | Gap | — | — |
| COST-02 | Cost center P&L | Partial | `/accounting/analytic-accounts`, analytic items | Analytic tagging only |
| COST-03 | Project profitability | Gap | — | — |

---

## 10. Controls, Security and Approval Workflows

| ID | Task | Status | Steps | Expected | Auto |
|----|------|--------|-------|----------|------|
| CTRL-01 | SoD: create vs approve payment | Gap | — | Different users | — |
| CTRL-02 | Read-only finance role | Gap | — | No post | — |
| CTRL-03 | Multi-level approval > threshold | Gap | — | — | — |
| CTRL-04 | Failed login / session | Partial | JWT expiry | 401 on bad token | — |
| CTRL-05 | Export controls | Gap | — | — | — |
| CTRL-06 | Restricted API by role | Pass | Login as `sales` user | Manual JE 403 | CFO-SEC-01 |

---

## 11. Month-End / Year-End Close

| ID | Task | Status | Steps | Expected | Auto |
|----|------|--------|-------|----------|------|
| CLOSE-01 | Close checklist (accruals, etc.) | Partial | Manual JEs + lock dates | Partial coverage | — |
| CLOSE-02 | Year-end closing entries | Pass | `/accounting/year-end` | Closing JE | CFO-CLOSE-01 |
| CLOSE-03 | Opening = prior closing balances | Partial | Year-end + new year | Manual verify COA | — |

---

## 12. Performance and Data Integrity

| ID | Task | Status | Notes |
|----|------|--------|-------|
| PERF-01 | 100K+ invoice load | Gap | Not in scope |
| PERF-02 | Concurrent posting | Gap | Not in scope |
| PERF-03 | Backup/restore integrity | Gap | Manual ops |

---

## Related docs

- [CFO_GAP_BACKLOG.md](./CFO_GAP_BACKLOG.md) — implementation priorities  
- Automated suite: `frontend/scripts/cfo-acceptance-test.mjs`  
- CRUD suite: `frontend/scripts/crud-acceptance-test.mjs` (`npm run test:crud`) — IDs `CRUD-CFG-*`, `CRUD-MD-*`, `CRUD-ACC-*`, `CRUD-DOC-*`
