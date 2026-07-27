-- Saudi Arabia fiscal localization (l10n_sa) foundation

INSERT INTO currencies (code, name, symbol) VALUES
    ('SAR', 'Saudi Riyal', '﷼')
ON CONFLICT (code) DO NOTHING;

INSERT INTO exchange_rates (currency_id, rate_date, rate)
SELECT id, CURRENT_DATE, 1.0 FROM currencies WHERE code = 'SAR'
ON CONFLICT DO NOTHING;

ALTER TABLE company_settings
    ADD COLUMN IF NOT EXISTS fiscal_localization_package VARCHAR(32) NOT NULL DEFAULT 'generic',
    ADD COLUMN IF NOT EXISTS district VARCHAR(128),
    ADD COLUMN IF NOT EXISTS building_number VARCHAR(64),
    ADD COLUMN IF NOT EXISTS plot_identification VARCHAR(64),
    ADD COLUMN IF NOT EXISTS commercial_registration VARCHAR(128),
    ADD COLUMN IF NOT EXISTS identification_scheme VARCHAR(128);

ALTER TABLE customer_invoices
    ADD COLUMN IF NOT EXISTS zatca_qr_base64 TEXT;

-- SA tax catalog (idempotent by name)
INSERT INTO taxes (name, rate)
SELECT 'VAT 0% (Zero-rated)', 0
WHERE NOT EXISTS (SELECT 1 FROM taxes WHERE name = 'VAT 0% (Zero-rated)');

INSERT INTO taxes (name, rate)
SELECT 'Exempt (0%)', 0
WHERE NOT EXISTS (SELECT 1 FROM taxes WHERE name = 'Exempt (0%)');

INSERT INTO taxes (name, rate)
SELECT 'VAT 15%', 15
WHERE NOT EXISTS (SELECT 1 FROM taxes WHERE name = 'VAT 15%');

UPDATE fiscal_positions SET name = 'Export (Zero-rated)', note = 'Export / zero-rated sales'
WHERE name = 'Export';

INSERT INTO fiscal_positions (name, note, active)
SELECT 'Export (Zero-rated)', 'Export / zero-rated sales', TRUE
WHERE NOT EXISTS (SELECT 1 FROM fiscal_positions WHERE name = 'Export (Zero-rated)');

INSERT INTO fiscal_positions (name, note, active)
SELECT 'Exempt', 'VAT-exempt supplies', TRUE
WHERE NOT EXISTS (SELECT 1 FROM fiscal_positions WHERE name = 'Exempt');

INSERT INTO fiscal_positions (name, note, active)
SELECT 'Domestic', 'Standard domestic tax rules', TRUE
WHERE NOT EXISTS (SELECT 1 FROM fiscal_positions WHERE name = 'Domestic');

-- Tax maps: map common source taxes onto SA destinations per fiscal position
INSERT INTO fiscal_position_tax_maps (fiscal_position_id, source_tax_id, destination_tax_id)
SELECT fp.id, src.id, dst.id
FROM fiscal_positions fp
CROSS JOIN taxes src
JOIN taxes dst ON dst.name = 'VAT 15%'
WHERE fp.name = 'Domestic'
  AND src.name IN ('VAT 15%', 'VAT 5%', 'VAT 14%', 'No Tax', 'VAT 0% (Zero-rated)', 'Exempt (0%)')
ON CONFLICT (fiscal_position_id, source_tax_id) DO UPDATE
SET destination_tax_id = EXCLUDED.destination_tax_id;

INSERT INTO fiscal_position_tax_maps (fiscal_position_id, source_tax_id, destination_tax_id)
SELECT fp.id, src.id, dst.id
FROM fiscal_positions fp
CROSS JOIN taxes src
JOIN taxes dst ON dst.name = 'VAT 0% (Zero-rated)'
WHERE fp.name = 'Export (Zero-rated)'
  AND src.name IN ('VAT 15%', 'VAT 5%', 'VAT 14%', 'No Tax', 'VAT 0% (Zero-rated)', 'Exempt (0%)')
ON CONFLICT (fiscal_position_id, source_tax_id) DO UPDATE
SET destination_tax_id = EXCLUDED.destination_tax_id;

INSERT INTO fiscal_position_tax_maps (fiscal_position_id, source_tax_id, destination_tax_id)
SELECT fp.id, src.id, dst.id
FROM fiscal_positions fp
CROSS JOIN taxes src
JOIN taxes dst ON dst.name = 'Exempt (0%)'
WHERE fp.name = 'Exempt'
  AND src.name IN ('VAT 15%', 'VAT 5%', 'VAT 14%', 'No Tax', 'VAT 0% (Zero-rated)', 'Exempt (0%)')
ON CONFLICT (fiscal_position_id, source_tax_id) DO UPDATE
SET destination_tax_id = EXCLUDED.destination_tax_id;
