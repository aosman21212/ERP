-- Odoo cheat sheet: tax accounts are balance-sheet current assets/liabilities, not AR/AP

UPDATE accounts SET type = 'Current Assets' WHERE code = '132000';
UPDATE accounts SET type = 'Current Liabilities' WHERE code = '252000';
