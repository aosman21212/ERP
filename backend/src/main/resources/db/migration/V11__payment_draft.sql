-- Odoo-like payment draft workflow

ALTER TABLE payments
    ADD COLUMN IF NOT EXISTS state VARCHAR(20) NOT NULL DEFAULT 'PAID',
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(100) DEFAULT 'Manual Payment',
    ADD COLUMN IF NOT EXISTS bank_account_label VARCHAR(200);

-- Existing payments were posted immediately
UPDATE payments SET state = 'PAID' WHERE state IS NULL OR state = '';
