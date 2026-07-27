CREATE TABLE IF NOT EXISTS horizontal_groups (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    report_type VARCHAR(64) NOT NULL DEFAULT 'BALANCE_SHEET',
    sequence INT DEFAULT 10,
    active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS payment_tokens (
    id BIGSERIAL PRIMARY KEY,
    partner_name VARCHAR(255) NOT NULL,
    provider VARCHAR(64) NOT NULL,
    token_ref VARCHAR(255),
    payment_method VARCHAR(64),
    active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS payment_transactions (
    id BIGSERIAL PRIMARY KEY,
    reference VARCHAR(255) NOT NULL,
    provider VARCHAR(64),
    amount NUMERIC(19,2) NOT NULL DEFAULT 0,
    state VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    partner_name VARCHAR(255),
    transaction_date DATE
);

CREATE TABLE IF NOT EXISTS online_sync_connections (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    provider VARCHAR(64) NOT NULL,
    account_number VARCHAR(128),
    active BOOLEAN DEFAULT TRUE,
    last_sync_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS accounting_report_configs (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    report_type VARCHAR(64) NOT NULL,
    active BOOLEAN DEFAULT TRUE,
    note TEXT
);

INSERT INTO horizontal_groups (name, report_type, sequence)
SELECT * FROM (VALUES
  ('Assets', 'BALANCE_SHEET', 10),
  ('Liabilities', 'BALANCE_SHEET', 20),
  ('Equity', 'BALANCE_SHEET', 30)
) AS v(name, report_type, sequence)
WHERE NOT EXISTS (SELECT 1 FROM horizontal_groups LIMIT 1);

INSERT INTO accounting_report_configs (name, report_type, note)
SELECT * FROM (VALUES
  ('Profit and Loss', 'PNL', 'Income statement layout'),
  ('Balance Sheet', 'BALANCE_SHEET', 'Statement of financial position'),
  ('General Ledger', 'GENERAL_LEDGER', 'Detailed account movements')
) AS v(name, report_type, note)
WHERE NOT EXISTS (SELECT 1 FROM accounting_report_configs LIMIT 1);
