-- Credit notes: reverse customer invoices; refunds reuse payments (OUTBOUND + AR)

ALTER TABLE customer_invoices
    ADD COLUMN IF NOT EXISTS document_type VARCHAR(20) NOT NULL DEFAULT 'INVOICE',
    ADD COLUMN IF NOT EXISTS reversed_invoice_id BIGINT REFERENCES customer_invoices(id);

CREATE INDEX IF NOT EXISTS idx_customer_invoices_document_type ON customer_invoices(document_type);
