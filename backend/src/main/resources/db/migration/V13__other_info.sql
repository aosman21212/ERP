-- Odoo "Other Info" tab fields on invoices and bills

ALTER TABLE customer_invoices
    ADD COLUMN IF NOT EXISTS customer_reference VARCHAR(200),
    ADD COLUMN IF NOT EXISTS salesperson VARCHAR(150),
    ADD COLUMN IF NOT EXISTS sales_team VARCHAR(100) DEFAULT 'Sales',
    ADD COLUMN IF NOT EXISTS recipient_bank VARCHAR(200),
    ADD COLUMN IF NOT EXISTS payment_reference VARCHAR(200) DEFAULT 'Standard communication',
    ADD COLUMN IF NOT EXISTS delivery_date DATE,
    ADD COLUMN IF NOT EXISTS campaign VARCHAR(150),
    ADD COLUMN IF NOT EXISTS medium VARCHAR(150),
    ADD COLUMN IF NOT EXISTS source VARCHAR(150),
    ADD COLUMN IF NOT EXISTS company_name VARCHAR(150) DEFAULT 'YourCompany',
    ADD COLUMN IF NOT EXISTS incoterm VARCHAR(100),
    ADD COLUMN IF NOT EXISTS incoterm_location VARCHAR(200),
    ADD COLUMN IF NOT EXISTS fiscal_position_id BIGINT REFERENCES fiscal_positions(id),
    ADD COLUMN IF NOT EXISTS inalterability_hash VARCHAR(200),
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(100),
    ADD COLUMN IF NOT EXISTS auto_post VARCHAR(20) DEFAULT 'No',
    ADD COLUMN IF NOT EXISTS reviewed BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE vendor_bills
    ADD COLUMN IF NOT EXISTS vendor_reference VARCHAR(200),
    ADD COLUMN IF NOT EXISTS recipient_bank VARCHAR(200),
    ADD COLUMN IF NOT EXISTS payment_reference VARCHAR(200),
    ADD COLUMN IF NOT EXISTS delivery_date DATE,
    ADD COLUMN IF NOT EXISTS company_name VARCHAR(150) DEFAULT 'YourCompany',
    ADD COLUMN IF NOT EXISTS fiscal_position_id BIGINT REFERENCES fiscal_positions(id),
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(100),
    ADD COLUMN IF NOT EXISTS auto_post VARCHAR(20) DEFAULT 'No',
    ADD COLUMN IF NOT EXISTS reviewed BOOLEAN NOT NULL DEFAULT FALSE;
