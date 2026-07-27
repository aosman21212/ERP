-- Odoo 19 plan: fiscal tax maps, currencies, bank statements, inventory, batch/deferred/closing

CREATE TABLE fiscal_position_tax_maps (
    id                   BIGSERIAL PRIMARY KEY,
    fiscal_position_id   BIGINT NOT NULL REFERENCES fiscal_positions(id) ON DELETE CASCADE,
    source_tax_id        BIGINT NOT NULL REFERENCES taxes(id),
    destination_tax_id   BIGINT NOT NULL REFERENCES taxes(id),
    UNIQUE (fiscal_position_id, source_tax_id)
);

CREATE TABLE currencies (
    id      BIGSERIAL PRIMARY KEY,
    code    VARCHAR(3) NOT NULL UNIQUE,
    name    VARCHAR(100) NOT NULL,
    symbol  VARCHAR(10),
    active  BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO currencies (code, name, symbol) VALUES
    ('USD', 'US Dollar', '$'),
    ('EUR', 'Euro', '€')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE exchange_rates (
    id          BIGSERIAL PRIMARY KEY,
    currency_id BIGINT NOT NULL REFERENCES currencies(id),
    rate_date   DATE NOT NULL,
    rate        NUMERIC(18, 6) NOT NULL,
    UNIQUE (currency_id, rate_date)
);

INSERT INTO exchange_rates (currency_id, rate_date, rate)
SELECT id, CURRENT_DATE, 1.0 FROM currencies WHERE code = 'USD'
ON CONFLICT DO NOTHING;

INSERT INTO exchange_rates (currency_id, rate_date, rate)
SELECT id, CURRENT_DATE, 0.92 FROM currencies WHERE code = 'EUR'
ON CONFLICT DO NOTHING;

ALTER TABLE customer_invoices ADD COLUMN IF NOT EXISTS currency_id BIGINT REFERENCES currencies(id);
ALTER TABLE vendor_bills ADD COLUMN IF NOT EXISTS currency_id BIGINT REFERENCES currencies(id);

ALTER TABLE customer_invoice_lines ADD COLUMN IF NOT EXISTS analytic_account_id BIGINT REFERENCES analytic_accounts(id);
ALTER TABLE vendor_bill_lines ADD COLUMN IF NOT EXISTS analytic_account_id BIGINT REFERENCES analytic_accounts(id);

ALTER TABLE company_settings ADD COLUMN IF NOT EXISTS currency_id BIGINT REFERENCES currencies(id);
UPDATE company_settings SET currency_id = (SELECT id FROM currencies WHERE code = 'USD' LIMIT 1)
WHERE currency_id IS NULL;

CREATE TABLE bank_statements (
    id             BIGSERIAL PRIMARY KEY,
    journal_id     BIGINT NOT NULL REFERENCES journals(id),
    name           VARCHAR(150) NOT NULL,
    statement_date DATE NOT NULL,
    balance_start  NUMERIC(18, 2) NOT NULL DEFAULT 0,
    balance_end    NUMERIC(18, 2),
    state          VARCHAR(20) NOT NULL DEFAULT 'OPEN'
);

CREATE TABLE bank_statement_lines (
    id                     BIGSERIAL PRIMARY KEY,
    statement_id           BIGINT NOT NULL REFERENCES bank_statements(id) ON DELETE CASCADE,
    line_date              DATE NOT NULL,
    label                  VARCHAR(300),
    reference              VARCHAR(100),
    amount                 NUMERIC(18, 2) NOT NULL,
    partner_name           VARCHAR(200),
    reconciled             BOOLEAN NOT NULL DEFAULT FALSE,
    journal_entry_line_id  BIGINT REFERENCES journal_entry_lines(id)
);

ALTER TABLE products ADD COLUMN IF NOT EXISTS qty_on_hand NUMERIC(18, 3) NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_storable BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE stock_moves (
    id               BIGSERIAL PRIMARY KEY,
    product_id       BIGINT NOT NULL REFERENCES products(id),
    quantity         NUMERIC(18, 3) NOT NULL,
    unit_cost        NUMERIC(18, 2) NOT NULL DEFAULT 0,
    move_type        VARCHAR(20) NOT NULL,
    reference        VARCHAR(100),
    move_date        DATE NOT NULL DEFAULT CURRENT_DATE,
    journal_entry_id BIGINT REFERENCES journal_entries(id)
);

CREATE TABLE batch_payments (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(100),
    journal_id    BIGINT REFERENCES journals(id),
    payment_date  DATE NOT NULL,
    payment_type  VARCHAR(20) NOT NULL,
    state         VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    amount_total  NUMERIC(18, 2) NOT NULL DEFAULT 0
);

CREATE TABLE batch_payment_lines (
    id          BIGSERIAL PRIMARY KEY,
    batch_id    BIGINT NOT NULL REFERENCES batch_payments(id) ON DELETE CASCADE,
    partner_id  BIGINT NOT NULL REFERENCES partners(id),
    amount      NUMERIC(18, 2) NOT NULL,
    payment_id  BIGINT REFERENCES payments(id),
    invoice_id  BIGINT REFERENCES customer_invoices(id),
    bill_id     BIGINT REFERENCES vendor_bills(id)
);

CREATE TABLE deferred_schedules (
    id                 BIGSERIAL PRIMARY KEY,
    name               VARCHAR(150) NOT NULL,
    schedule_type      VARCHAR(20) NOT NULL,
    start_date         DATE NOT NULL,
    end_date           DATE NOT NULL,
    total_amount       NUMERIC(18, 2) NOT NULL,
    source_account_id  BIGINT REFERENCES accounts(id),
    dest_account_id    BIGINT REFERENCES accounts(id),
    journal_id         BIGINT REFERENCES journals(id),
    partner_id         BIGINT REFERENCES partners(id),
    state              VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    recognized_amount  NUMERIC(18, 2) NOT NULL DEFAULT 0
);

CREATE TABLE fiscal_year_closings (
    id              BIGSERIAL PRIMARY KEY,
    fiscal_year_end DATE NOT NULL,
    journal_id      BIGINT REFERENCES journals(id),
    entry_id        BIGINT REFERENCES journal_entries(id),
    closed_at       TIMESTAMP,
    state           VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
);
