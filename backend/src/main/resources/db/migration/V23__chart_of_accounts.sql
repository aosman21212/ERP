-- Odoo Chart of Accounts: reconciliation, deprecated, default tax, account groups

ALTER TABLE accounts ADD COLUMN allow_reconciliation BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE accounts ADD COLUMN deprecated BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE accounts ADD COLUMN default_tax_id BIGINT REFERENCES taxes(id);
ALTER TABLE accounts ADD COLUMN group_id BIGINT REFERENCES account_groups(id);

-- Align account group prefixes with 6-digit Odoo COA (V18)
UPDATE account_groups SET code_start = '100000', code_end = '199999' WHERE name = 'Assets';
UPDATE account_groups SET code_start = '200000', code_end = '299999' WHERE name = 'Liabilities';
UPDATE account_groups SET code_start = '300000', code_end = '399999' WHERE name = 'Equity';
UPDATE account_groups SET code_start = '400000', code_end = '499999' WHERE name = 'Income';
UPDATE account_groups SET code_start = '500000', code_end = '699999' WHERE name = 'Expenses';

-- Odoo account type: Depreciation (cheat sheet P&L)
UPDATE accounts SET type = 'Depreciation' WHERE code = '650000';

-- Allow reconciliation on AR/AP and liquidity accounts (Odoo bank reconciliation)
UPDATE accounts SET allow_reconciliation = TRUE
WHERE type IN ('Receivable', 'Payable', 'Bank and Cash', 'Credit Card');

-- Auto-assign account groups from code prefix
UPDATE accounts a
SET group_id = g.id
FROM account_groups g
WHERE g.code_start IS NOT NULL
  AND g.code_end IS NOT NULL
  AND a.code >= g.code_start
  AND a.code <= g.code_end
  AND a.group_id IS NULL;
