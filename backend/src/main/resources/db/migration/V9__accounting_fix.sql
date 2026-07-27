-- Odoo-like chart additions: input VAT, fixed assets, depreciation

INSERT INTO accounts (code, name, type)
SELECT v.code, v.name, v.type
FROM (VALUES
    ('1300', 'Tax Receivable', 'ASSET'),
    ('1600', 'Fixed Assets', 'ASSET'),
    ('1601', 'Accumulated Depreciation', 'ASSET'),
    ('6100', 'Depreciation Expense', 'EXPENSE')
) AS v(code, name, type)
WHERE NOT EXISTS (SELECT 1 FROM accounts a WHERE a.code = v.code);
