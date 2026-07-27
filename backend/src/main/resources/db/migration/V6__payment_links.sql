-- Link payments to the source document so invoices/bills can be reconciled and marked PAID

ALTER TABLE payments ADD COLUMN customer_invoice_id BIGINT REFERENCES customer_invoices(id);
ALTER TABLE payments ADD COLUMN vendor_bill_id BIGINT REFERENCES vendor_bills(id);
