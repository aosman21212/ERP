-- Optional invoice/bill fields for Odoo form (due date, terms, narration)

ALTER TABLE customer_invoices
    ADD COLUMN IF NOT EXISTS due_date DATE,
    ADD COLUMN IF NOT EXISTS narration TEXT,
    ADD COLUMN IF NOT EXISTS payment_term_id BIGINT REFERENCES payment_terms(id);

ALTER TABLE vendor_bills
    ADD COLUMN IF NOT EXISTS due_date DATE,
    ADD COLUMN IF NOT EXISTS narration TEXT,
    ADD COLUMN IF NOT EXISTS payment_term_id BIGINT REFERENCES payment_terms(id);
