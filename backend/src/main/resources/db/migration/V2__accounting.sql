-- Accounting: chart of accounts, journals, entries, payments

CREATE TABLE accounts (
    id   BIGSERIAL PRIMARY KEY,
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    type VARCHAR(30) NOT NULL   -- ASSET, LIABILITY, EQUITY, INCOME, EXPENSE
);

CREATE TABLE journals (
    id   BIGSERIAL PRIMARY KEY,
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    type VARCHAR(30) NOT NULL   -- SALE, PURCHASE, BANK, CASH, GENERAL
);

CREATE TABLE journal_entries (
    id           BIGSERIAL PRIMARY KEY,
    entry_number VARCHAR(50),
    journal_id   BIGINT NOT NULL REFERENCES journals(id),
    entry_date   DATE NOT NULL DEFAULT CURRENT_DATE,
    reference    VARCHAR(200),
    state        VARCHAR(20) NOT NULL DEFAULT 'DRAFT',  -- DRAFT, POSTED
    created_at   TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE journal_entry_lines (
    id         BIGSERIAL PRIMARY KEY,
    entry_id   BIGINT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_id BIGINT NOT NULL REFERENCES accounts(id),
    partner_id BIGINT REFERENCES partners(id),
    label      VARCHAR(200),
    debit      NUMERIC(14,2) NOT NULL DEFAULT 0,
    credit     NUMERIC(14,2) NOT NULL DEFAULT 0
);

CREATE TABLE payments (
    id           BIGSERIAL PRIMARY KEY,
    partner_id   BIGINT REFERENCES partners(id),
    journal_id   BIGINT REFERENCES journals(id),
    amount       NUMERIC(14,2) NOT NULL,
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_type VARCHAR(20) NOT NULL,   -- INBOUND, OUTBOUND
    memo         VARCHAR(200),
    created_at   TIMESTAMP NOT NULL DEFAULT now()
);
