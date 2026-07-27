ALTER TABLE customer_invoice_lines
    ADD COLUMN IF NOT EXISTS account_id BIGINT REFERENCES accounts(id);

ALTER TABLE vendor_bill_lines
    ADD COLUMN IF NOT EXISTS account_id BIGINT REFERENCES accounts(id);

UPDATE customer_invoice_lines cil
SET account_id = a.id
FROM accounts a
WHERE cil.account_id IS NULL AND a.code = '4000';

UPDATE vendor_bill_lines vbl
SET account_id = a.id
FROM accounts a
WHERE vbl.account_id IS NULL AND a.code = '6000';
