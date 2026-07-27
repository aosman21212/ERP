-- Vendor credit notes (Odoo: reverse vendor bills) + separate Cash account for CASH journal

ALTER TABLE vendor_bills
    ADD COLUMN IF NOT EXISTS document_type VARCHAR(20) NOT NULL DEFAULT 'BILL',
    ADD COLUMN IF NOT EXISTS reversed_bill_id BIGINT REFERENCES vendor_bills(id);

CREATE INDEX IF NOT EXISTS idx_vendor_bills_document_type ON vendor_bills(document_type);

-- Ensure Cash is distinct from Bank (Odoo Bank and Cash)
INSERT INTO accounts (code, name, type)
SELECT '101405', 'Cash', 'Bank and Cash'
WHERE NOT EXISTS (SELECT 1 FROM accounts WHERE code = '101405');

UPDATE journals j
SET default_account_id = (SELECT id FROM accounts WHERE code = '101405' LIMIT 1)
WHERE j.type = 'CASH'
  AND EXISTS (SELECT 1 FROM accounts WHERE code = '101405');

UPDATE journals j
SET default_account_id = (SELECT id FROM accounts WHERE code = '101401' LIMIT 1)
WHERE j.type = 'BANK'
  AND (j.default_account_id IS NULL
       OR j.default_account_id IN (SELECT id FROM accounts WHERE code = '101405'));
