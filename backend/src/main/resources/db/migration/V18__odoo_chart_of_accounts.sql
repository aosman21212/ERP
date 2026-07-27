-- Odoo-like Chart of Accounts (from account.account export)
-- Remap legacy short codes → Odoo codes, then upsert full COA.

ALTER TABLE accounts ALTER COLUMN type TYPE VARCHAR(64);

-- 1) Remap existing seeded accounts in place (preserve IDs / FKs)
UPDATE accounts SET code = '101401', name = 'Bank', type = 'Bank and Cash' WHERE code = '1010';
UPDATE accounts SET code = '121000', name = 'Account Receivable', type = 'Receivable' WHERE code = '1200';
UPDATE accounts SET code = '110100', name = 'Stock Valuation', type = 'Current Assets' WHERE code = '1500';
UPDATE accounts SET code = '132000', name = 'Tax Receivable', type = 'Receivable' WHERE code = '1300';
UPDATE accounts SET code = '151000', name = 'Fixed Asset', type = 'Fixed Assets' WHERE code = '1600';
UPDATE accounts SET code = '151100', name = 'Accumulated Depreciation', type = 'Fixed Assets' WHERE code = '1601';
UPDATE accounts SET code = '211000', name = 'Account Payable', type = 'Payable' WHERE code = '2000';
UPDATE accounts SET code = '252000', name = 'Tax Payable', type = 'Payable' WHERE code = '2100';
UPDATE accounts SET code = '301000', name = 'Capital', type = 'Equity' WHERE code = '3000';
UPDATE accounts SET code = '400000', name = 'Product Sales', type = 'Income' WHERE code = '4000';
UPDATE accounts SET code = '500000', name = 'Cost of Goods Sold', type = 'Cost of Revenue' WHERE code = '5000';
UPDATE accounts SET code = '600000', name = 'Expenses', type = 'Expenses' WHERE code = '6000';
UPDATE accounts SET code = '650000', name = 'Depreciation Expense', type = 'Expenses' WHERE code = '6100';

-- Cash (1000): point lines to Bank, then remove duplicate if unused
UPDATE journal_entry_lines jel
SET account_id = (SELECT id FROM accounts WHERE code = '101401' LIMIT 1)
WHERE account_id = (SELECT id FROM accounts WHERE code = '1000' LIMIT 1)
  AND EXISTS (SELECT 1 FROM accounts WHERE code = '101401');

UPDATE journals j
SET default_account_id = (SELECT id FROM accounts WHERE code = '101401' LIMIT 1)
WHERE default_account_id = (SELECT id FROM accounts WHERE code = '1000' LIMIT 1);

UPDATE partners
SET property_account_receivable_id = (SELECT id FROM accounts WHERE code = '121000' LIMIT 1)
WHERE property_account_receivable_id = (SELECT id FROM accounts WHERE code = '1000' LIMIT 1);

UPDATE partners
SET property_account_payable_id = (SELECT id FROM accounts WHERE code = '211000' LIMIT 1)
WHERE property_account_payable_id = (SELECT id FROM accounts WHERE code = '1000' LIMIT 1);

-- Drop legacy Cash if nothing still references it
DELETE FROM accounts a
WHERE a.code = '1000'
  AND NOT EXISTS (SELECT 1 FROM journal_entry_lines jel WHERE jel.account_id = a.id)
  AND NOT EXISTS (SELECT 1 FROM journals j WHERE j.default_account_id = a.id)
  AND NOT EXISTS (SELECT 1 FROM partners p WHERE p.property_account_receivable_id = a.id OR p.property_account_payable_id = a.id)
  AND NOT EXISTS (SELECT 1 FROM reconciliation_models rm WHERE rm.account_id = a.id)
  AND NOT EXISTS (SELECT 1 FROM budget_lines bl WHERE bl.account_id = a.id)
  AND NOT EXISTS (SELECT 1 FROM transfer_rules t WHERE t.source_account_id = a.id OR t.dest_account_id = a.id)
  AND NOT EXISTS (SELECT 1 FROM assets ast WHERE ast.fixed_asset_account_id = a.id OR ast.depreciation_account_id = a.id OR ast.expense_account_id = a.id)
  AND NOT EXISTS (SELECT 1 FROM customer_invoice_lines cil WHERE cil.account_id = a.id)
  AND NOT EXISTS (SELECT 1 FROM vendor_bill_lines vbl WHERE vbl.account_id = a.id);

-- If Cash still exists (referenced), convert it to Outstanding Receipts style bank companion
UPDATE accounts SET code = '101405', name = 'Cash', type = 'Bank and Cash' WHERE code = '1000';

-- 2) Upsert full Odoo COA from export
INSERT INTO accounts (code, name, type) VALUES
    ('101000', 'Current Assets', 'Current Assets'),
    ('101300', 'Account Receivable (PoS)', 'Receivable'),
    ('101401', 'Bank', 'Bank and Cash'),
    ('101402', 'Bank Suspense Account', 'Current Assets'),
    ('101403', 'Outstanding Receipts', 'Current Assets'),
    ('101404', 'Outstanding Payments', 'Current Assets'),
    ('101701', 'Liquidity Transfer', 'Current Assets'),
    ('110100', 'Stock Valuation', 'Current Assets'),
    ('110400', 'Cost of Production', 'Current Assets'),
    ('110500', 'Work in Progress', 'Current Assets'),
    ('121000', 'Account Receivable', 'Receivable'),
    ('121100', 'Products to receive', 'Current Assets'),
    ('122000', 'Owner''s Current Account', 'Receivable'),
    ('128000', 'Prepaid Expenses', 'Current Assets'),
    ('131000', 'Tax Paid', 'Current Assets'),
    ('132000', 'Tax Receivable', 'Receivable'),
    ('141000', 'Prepayments', 'Prepayments'),
    ('151000', 'Fixed Asset', 'Fixed Assets'),
    ('191000', 'Non-current assets', 'Non-current Assets'),
    ('201000', 'Current Liabilities', 'Current Liabilities'),
    ('201100', 'Credit Card', 'Credit Card'),
    ('211000', 'Account Payable', 'Payable'),
    ('211100', 'Bills to receive', 'Current Liabilities'),
    ('212000', 'Deferred Revenue', 'Current Liabilities'),
    ('230000', 'Salary Payable', 'Current Liabilities'),
    ('230100', 'Employee Payroll Taxes', 'Current Liabilities'),
    ('230200', 'Employer Payroll Taxes', 'Current Liabilities'),
    ('251000', 'Tax Received', 'Current Liabilities'),
    ('252000', 'Tax Payable', 'Payable'),
    ('291000', 'Non-current Liabilities', 'Non-current Liabilities'),
    ('301000', 'Capital', 'Equity'),
    ('302000', 'Dividends', 'Equity'),
    ('400000', 'Product Sales', 'Income'),
    ('441000', 'Foreign Exchange Gain', 'Income'),
    ('442000', 'Cash Difference Gain', 'Income'),
    ('443000', 'Cash Discount Loss', 'Expenses'),
    ('450000', 'Other Income', 'Other Income'),
    ('500000', 'Cost of Goods Sold', 'Cost of Revenue'),
    ('600000', 'Expenses', 'Expenses'),
    ('610000', 'Stock Variation', 'Expenses'),
    ('611000', 'Purchase of Equipments', 'Expenses'),
    ('612000', 'Rent', 'Expenses'),
    ('620000', 'Bank Fees', 'Expenses'),
    ('630000', 'Salary Expenses', 'Expenses'),
    ('641000', 'Foreign Exchange Loss', 'Expenses'),
    ('642000', 'Cash Difference Loss', 'Expenses'),
    ('643000', 'Cash Discount Gain', 'Income'),
    ('961000', 'RD Expenses', 'Expenses'),
    ('962000', 'Sales Expenses', 'Expenses'),
    ('999998', 'Accumulated Retained Earnings', 'Current Year Earnings'),
    ('999999', 'Profit or Loss Appropriation', 'Current Year Earnings')
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    type = EXCLUDED.type;

-- Keep depreciation helper accounts used by asset module (not in Excel export)
INSERT INTO accounts (code, name, type) VALUES
    ('151100', 'Accumulated Depreciation', 'Fixed Assets'),
    ('650000', 'Depreciation Expense', 'Expenses')
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    type = EXCLUDED.type;

-- 3) Refresh journal default accounts to Bank where still null / cash-like
UPDATE journals j
SET default_account_id = (SELECT id FROM accounts WHERE code = '101401' LIMIT 1)
WHERE j.code IN ('BNK', 'CSH')
  AND (j.default_account_id IS NULL
       OR j.default_account_id IN (SELECT id FROM accounts WHERE type = 'Bank and Cash'));
