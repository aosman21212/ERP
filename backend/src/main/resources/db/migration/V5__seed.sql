-- Seed reference data (admin user is seeded in Java so the password is hashed)

INSERT INTO roles (name) VALUES
    ('ADMIN'), ('SALES'), ('PURCHASE'), ('ACCOUNTANT');

INSERT INTO uom (name, code) VALUES
    ('Unit', 'UNIT'),
    ('Hour', 'HOUR'),
    ('Kilogram', 'KG'),
    ('Liter', 'L');

INSERT INTO taxes (name, rate) VALUES
    ('No Tax', 0),
    ('VAT 5%', 5),
    ('VAT 14%', 14),
    ('VAT 15%', 15);

-- Chart of accounts
INSERT INTO accounts (code, name, type) VALUES
    ('1000', 'Cash', 'ASSET'),
    ('1010', 'Bank', 'ASSET'),
    ('1200', 'Accounts Receivable', 'ASSET'),
    ('1500', 'Inventory', 'ASSET'),
    ('2000', 'Accounts Payable', 'LIABILITY'),
    ('2100', 'Tax Payable', 'LIABILITY'),
    ('3000', 'Owner Equity', 'EQUITY'),
    ('4000', 'Sales Income', 'INCOME'),
    ('5000', 'Cost of Goods Sold', 'EXPENSE'),
    ('6000', 'Operating Expense', 'EXPENSE');

-- Journals
INSERT INTO journals (code, name, type) VALUES
    ('SAL', 'Sales Journal', 'SALE'),
    ('PUR', 'Purchase Journal', 'PURCHASE'),
    ('BNK', 'Bank Journal', 'BANK'),
    ('CSH', 'Cash Journal', 'CASH'),
    ('GEN', 'General Journal', 'GENERAL');

-- Sample partners
INSERT INTO partners (name, is_customer, is_vendor, email, phone) VALUES
    ('Acme Retail', TRUE, FALSE, 'sales@acme.example', '+1000000001'),
    ('Globex Corp', TRUE, FALSE, 'orders@globex.example', '+1000000002'),
    ('Initech Supplies', FALSE, TRUE, 'ap@initech.example', '+1000000003'),
    ('Umbrella Wholesale', FALSE, TRUE, 'billing@umbrella.example', '+1000000004');

-- Sample products (UNIT uom, VAT 14%)
INSERT INTO products (name, sku, sale_price, cost_price, uom_id, tax_id)
SELECT p.name, p.sku, p.sale_price, p.cost_price, u.id, t.id
FROM (VALUES
    ('Office Chair', 'CHR-001', 120.00, 70.00),
    ('Standing Desk', 'DSK-001', 350.00, 210.00),
    ('Laptop Stand', 'STD-001', 45.00, 22.00),
    ('Wireless Mouse', 'MSE-001', 25.00, 11.00)
) AS p(name, sku, sale_price, cost_price)
CROSS JOIN (SELECT id FROM uom WHERE code = 'UNIT') u
CROSS JOIN (SELECT id FROM taxes WHERE name = 'VAT 14%') t;
