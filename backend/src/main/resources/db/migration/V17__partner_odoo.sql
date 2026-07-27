-- Odoo-like partner / customer fields

ALTER TABLE partners
    ADD COLUMN IF NOT EXISTS is_company BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS english_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS street VARCHAR(255),
    ADD COLUMN IF NOT EXISTS neighborhood VARCHAR(255),
    ADD COLUMN IF NOT EXISTS city VARCHAR(128),
    ADD COLUMN IF NOT EXISTS state VARCHAR(128),
    ADD COLUMN IF NOT EXISTS zip VARCHAR(32),
    ADD COLUMN IF NOT EXISTS country VARCHAR(128),
    ADD COLUMN IF NOT EXISTS building_number VARCHAR(64),
    ADD COLUMN IF NOT EXISTS plot_identification VARCHAR(64),
    ADD COLUMN IF NOT EXISTS commercial_registration VARCHAR(128),
    ADD COLUMN IF NOT EXISTS vat VARCHAR(64),
    ADD COLUMN IF NOT EXISTS mobile VARCHAR(64),
    ADD COLUMN IF NOT EXISTS website VARCHAR(255),
    ADD COLUMN IF NOT EXISTS language VARCHAR(64) DEFAULT 'English (US)',
    ADD COLUMN IF NOT EXISTS tags VARCHAR(255),
    ADD COLUMN IF NOT EXISTS partner_revenue_type VARCHAR(128),
    ADD COLUMN IF NOT EXISTS salesperson VARCHAR(255),
    ADD COLUMN IF NOT EXISTS sales_team VARCHAR(128),
    ADD COLUMN IF NOT EXISTS payment_term_id BIGINT REFERENCES payment_terms(id),
    ADD COLUMN IF NOT EXISTS pricelist VARCHAR(128),
    ADD COLUMN IF NOT EXISTS buyer VARCHAR(255),
    ADD COLUMN IF NOT EXISTS purchase_payment_term_id BIGINT REFERENCES payment_terms(id),
    ADD COLUMN IF NOT EXISTS receipt_reminder BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS supplier_currency VARCHAR(16) DEFAULT 'SAR',
    ADD COLUMN IF NOT EXISTS fiscal_position_id BIGINT REFERENCES fiscal_positions(id),
    ADD COLUMN IF NOT EXISTS credit_limit NUMERIC(14,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS company_id VARCHAR(128),
    ADD COLUMN IF NOT EXISTS reference VARCHAR(128),
    ADD COLUMN IF NOT EXISTS company_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS industry VARCHAR(128),
    ADD COLUMN IF NOT EXISTS customer_location VARCHAR(255) DEFAULT 'Partner Locations/Customers',
    ADD COLUMN IF NOT EXISTS supplier_location VARCHAR(255) DEFAULT 'Partner Locations/Vendors',
    ADD COLUMN IF NOT EXISTS einvoice_format VARCHAR(64),
    ADD COLUMN IF NOT EXISTS property_account_receivable_id BIGINT REFERENCES accounts(id),
    ADD COLUMN IF NOT EXISTS property_account_payable_id BIGINT REFERENCES accounts(id),
    ADD COLUMN IF NOT EXISTS notes TEXT,
    ADD COLUMN IF NOT EXISTS sale_order_warning TEXT;

-- Migrate legacy address into street when empty
UPDATE partners SET street = address WHERE street IS NULL AND address IS NOT NULL;

CREATE TABLE IF NOT EXISTS partner_contacts (
    id          BIGSERIAL PRIMARY KEY,
    partner_id  BIGINT NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
    name        VARCHAR(255) NOT NULL,
    type        VARCHAR(64) DEFAULT 'Contact',
    email       VARCHAR(255),
    phone       VARCHAR(64),
    street      VARCHAR(255),
    city        VARCHAR(128)
);

CREATE TABLE IF NOT EXISTS partner_bank_accounts (
    id              BIGSERIAL PRIMARY KEY,
    partner_id      BIGINT NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
    account_number  VARCHAR(128) NOT NULL,
    bank_name       VARCHAR(255),
    send_money      BOOLEAN DEFAULT FALSE
);
