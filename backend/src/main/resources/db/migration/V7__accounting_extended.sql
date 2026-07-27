-- Extended accounting: lock dates, reconcile fields, analytics, budgets, assets, transfers

ALTER TABLE journals ADD COLUMN default_account_id BIGINT REFERENCES accounts(id);

ALTER TABLE journal_entry_lines
    ADD COLUMN reconciled BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN amount_residual NUMERIC(14,2) NOT NULL DEFAULT 0;

-- Company settings (single row)
CREATE TABLE company_settings (
    id              BIGSERIAL PRIMARY KEY,
    lock_date       DATE,
    adviser_lock_date DATE,
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
);

INSERT INTO company_settings (lock_date, adviser_lock_date) VALUES (NULL, NULL);

-- Analytic accounts (cost centers / projects)
CREATE TABLE analytic_accounts (
    id   BIGSERIAL PRIMARY KEY,
    code VARCHAR(20) UNIQUE,
    name VARCHAR(150) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE analytic_lines (
    id                  BIGSERIAL PRIMARY KEY,
    journal_entry_line_id BIGINT NOT NULL REFERENCES journal_entry_lines(id) ON DELETE CASCADE,
    analytic_account_id BIGINT NOT NULL REFERENCES analytic_accounts(id),
    amount              NUMERIC(14,2) NOT NULL DEFAULT 0
);

-- Budgets
CREATE TABLE budgets (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(150) NOT NULL,
    date_from  DATE NOT NULL,
    date_to    DATE NOT NULL,
    state      VARCHAR(20) NOT NULL DEFAULT 'DRAFT'  -- DRAFT, CONFIRMED
);

CREATE TABLE budget_lines (
    id             BIGSERIAL PRIMARY KEY,
    budget_id      BIGINT NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
    account_id     BIGINT NOT NULL REFERENCES accounts(id),
    planned_amount NUMERIC(14,2) NOT NULL DEFAULT 0
);

-- Fixed assets
CREATE TABLE assets (
    id                      BIGSERIAL PRIMARY KEY,
    name                    VARCHAR(200) NOT NULL,
    category                VARCHAR(100),
    purchase_value          NUMERIC(14,2) NOT NULL,
    acquisition_date        DATE NOT NULL DEFAULT CURRENT_DATE,
    useful_life_months      INT NOT NULL DEFAULT 60,
    accumulated_depreciation NUMERIC(14,2) NOT NULL DEFAULT 0,
    state                   VARCHAR(20) NOT NULL DEFAULT 'DRAFT'  -- DRAFT, RUNNING, CLOSED
);

-- Automatic transfer rules
CREATE TABLE transfer_rules (
    id                BIGSERIAL PRIMARY KEY,
    name              VARCHAR(150) NOT NULL,
    journal_id        BIGINT NOT NULL REFERENCES journals(id),
    source_account_id BIGINT NOT NULL REFERENCES accounts(id),
    dest_account_id   BIGINT NOT NULL REFERENCES accounts(id),
    amount            NUMERIC(14,2),
    percent           NUMERIC(6,3),
    active            BOOLEAN NOT NULL DEFAULT TRUE,
    frequency         VARCHAR(20) NOT NULL DEFAULT 'MANUAL'  -- MANUAL, MONTHLY
);

-- Seed analytic accounts
INSERT INTO analytic_accounts (code, name) VALUES
    ('CC-001', 'Sales Department'),
    ('CC-002', 'Operations'),
    ('CC-003', 'Administration');

-- Set default accounts on journals
UPDATE journals j SET default_account_id = a.id
FROM accounts a
WHERE (j.code = 'SAL' AND a.code = '4000')
   OR (j.code = 'PUR' AND a.code = '6000')
   OR (j.code = 'BNK' AND a.code = '1010')
   OR (j.code = 'CSH' AND a.code = '1000')
   OR (j.code = 'GEN' AND a.code = '3000');
