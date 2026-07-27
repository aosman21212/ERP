INSERT INTO accounts (code, name, type, allow_reconciliation, deprecated)
SELECT '999998', 'Accumulated Retained Earnings', 'Current Year Earnings', FALSE, FALSE
WHERE NOT EXISTS (SELECT 1 FROM accounts WHERE code = '999998');
