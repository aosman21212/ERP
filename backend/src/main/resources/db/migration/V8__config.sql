-- Configuration / Settings (Odoo-style)

CREATE TABLE payment_terms (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    days INT NOT NULL DEFAULT 0,
    note VARCHAR(300)
);

CREATE TABLE follow_up_levels (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(150) NOT NULL,
    delay_days INT NOT NULL DEFAULT 0,
    action     VARCHAR(200)
);

CREATE TABLE bank_accounts (
    id             BIGSERIAL PRIMARY KEY,
    name           VARCHAR(150) NOT NULL,
    account_number VARCHAR(50),
    bank_name      VARCHAR(150),
    journal_id     BIGINT REFERENCES journals(id),
    active         BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE reconciliation_models (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(150) NOT NULL,
    account_id BIGINT REFERENCES accounts(id),
    match_type VARCHAR(30) NOT NULL DEFAULT 'INVOICE_MATCHING'
);

CREATE TABLE fiscal_positions (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    note VARCHAR(300),
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE account_tags (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(20)
);

CREATE TABLE account_groups (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(150) NOT NULL,
    code_start VARCHAR(20),
    code_end   VARCHAR(20)
);

CREATE TABLE payment_methods (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(30) UNIQUE,
    payment_type VARCHAR(20) NOT NULL DEFAULT 'INBOUND'
);

CREATE TABLE payment_providers (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(150) NOT NULL,
    provider_code VARCHAR(50),
    enabled       BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE asset_models (
    id                      BIGSERIAL PRIMARY KEY,
    name                    VARCHAR(150) NOT NULL,
    depreciation_months     INT NOT NULL DEFAULT 60,
    method                  VARCHAR(30) NOT NULL DEFAULT 'LINEAR'
);

CREATE TABLE product_categories (
    id        BIGSERIAL PRIMARY KEY,
    name      VARCHAR(150) NOT NULL,
    parent_id BIGINT REFERENCES product_categories(id)
);

CREATE TABLE cash_roundings (
    id     BIGSERIAL PRIMARY KEY,
    name   VARCHAR(100) NOT NULL,
    rounding NUMERIC(8,4) NOT NULL DEFAULT 0.01,
    strategy VARCHAR(30) NOT NULL DEFAULT 'HALF_UP'
);

CREATE TABLE budgetary_positions (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL
);

CREATE TABLE analytic_plans (
    id     BIGSERIAL PRIMARY KEY,
    name   VARCHAR(150) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE analytic_distribution_models (
    id                  BIGSERIAL PRIMARY KEY,
    name                VARCHAR(150) NOT NULL,
    analytic_account_id BIGINT REFERENCES analytic_accounts(id),
    percent             NUMERIC(6,2) NOT NULL DEFAULT 100
);

-- Seed defaults
INSERT INTO payment_terms (name, days, note) VALUES
    ('Immediate', 0, 'Payment due immediately'),
    ('Net 15', 15, 'Payment within 15 days'),
    ('Net 30', 30, 'Payment within 30 days'),
    ('Net 60', 60, 'Payment within 60 days');

INSERT INTO follow_up_levels (name, delay_days, action) VALUES
    ('Reminder', 7, 'Send payment reminder email'),
    ('Second notice', 14, 'Send second notice'),
    ('Final notice', 30, 'Escalate to collections');

INSERT INTO bank_accounts (name, account_number, bank_name, journal_id)
SELECT 'Main Business Account', '****4521', 'National Bank', j.id FROM journals j WHERE j.code = 'BNK';

INSERT INTO fiscal_positions (name, note) VALUES
    ('Domestic', 'Standard domestic tax rules'),
    ('Export', 'Export / zero-rated sales');

INSERT INTO account_tags (name, color) VALUES
    ('Operating', 'blue'),
    ('Non-operating', 'gray'),
    ('Depreciation', 'orange');

INSERT INTO account_groups (name, code_start, code_end) VALUES
    ('Assets', '1000', '1999'),
    ('Liabilities', '2000', '2999'),
    ('Equity', '3000', '3999'),
    ('Income', '4000', '4999'),
    ('Expenses', '5000', '6999');

INSERT INTO payment_methods (name, code, payment_type) VALUES
    ('Bank Transfer', 'BANK', 'INBOUND'),
    ('Cash', 'CASH', 'INBOUND'),
    ('Check', 'CHECK', 'INBOUND'),
    ('Wire Out', 'WIRE', 'OUTBOUND');

INSERT INTO payment_providers (name, provider_code, enabled) VALUES
    ('Manual', 'manual', TRUE),
    ('Stripe', 'stripe', FALSE),
    ('PayPal', 'paypal', FALSE);

INSERT INTO asset_models (name, depreciation_months, method) VALUES
    ('Computer Equipment', 36, 'LINEAR'),
    ('Office Furniture', 84, 'LINEAR'),
    ('Vehicles', 60, 'LINEAR');

INSERT INTO product_categories (name) VALUES
    ('Goods'), ('Services'), ('Consumables');

INSERT INTO cash_roundings (name, rounding, strategy) VALUES
    ('Cash rounding 0.05', 0.05, 'HALF_UP');

INSERT INTO budgetary_positions (name) VALUES
    ('Operations'), ('Marketing'), ('R&D');

INSERT INTO analytic_plans (name) VALUES
    ('Default Plan'), ('Projects Plan');

INSERT INTO analytic_distribution_models (name, analytic_account_id, percent)
SELECT 'Sales 100%', id, 100 FROM analytic_accounts WHERE code = 'CC-001';
