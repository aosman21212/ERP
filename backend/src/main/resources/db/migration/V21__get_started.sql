-- Odoo Get started: fiscal periods, company data, document layout, bank IBAN/BIC, onboarding flags

ALTER TABLE company_settings
    ADD COLUMN IF NOT EXISTS fiscal_year_start DATE,
    ADD COLUMN IF NOT EXISTS fiscal_year_end DATE,
    ADD COLUMN IF NOT EXISTS tax_return_periodicity VARCHAR(20) DEFAULT 'MONTHLY',
    ADD COLUMN IF NOT EXISTS company_name VARCHAR(255) DEFAULT 'YourCompany',
    ADD COLUMN IF NOT EXISTS street VARCHAR(255),
    ADD COLUMN IF NOT EXISTS city VARCHAR(120),
    ADD COLUMN IF NOT EXISTS zip VARCHAR(40),
    ADD COLUMN IF NOT EXISTS country VARCHAR(120),
    ADD COLUMN IF NOT EXISTS phone VARCHAR(80),
    ADD COLUMN IF NOT EXISTS email VARCHAR(160),
    ADD COLUMN IF NOT EXISTS website VARCHAR(255),
    ADD COLUMN IF NOT EXISTS vat VARCHAR(80),
    ADD COLUMN IF NOT EXISTS logo_url TEXT,
    ADD COLUMN IF NOT EXISTS document_primary_color VARCHAR(20) DEFAULT '#714B67',
    ADD COLUMN IF NOT EXISTS document_footer TEXT,
    ADD COLUMN IF NOT EXISTS terms_url VARCHAR(255),
    ADD COLUMN IF NOT EXISTS accounting_onboarding_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS invoicing_onboarding_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS opening_balances_set BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE company_settings
SET fiscal_year_start = DATE_TRUNC('year', CURRENT_DATE)::date,
    fiscal_year_end = (DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '1 year - 1 day')::date
WHERE fiscal_year_start IS NULL;

ALTER TABLE bank_accounts
    ADD COLUMN IF NOT EXISTS iban VARCHAR(64),
    ADD COLUMN IF NOT EXISTS bic VARCHAR(32);

-- Prefer account_number as IBAN when it looks like one
UPDATE bank_accounts
SET iban = account_number
WHERE iban IS NULL AND account_number IS NOT NULL AND LENGTH(account_number) >= 12;
