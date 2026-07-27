-- Odoo-like fixed assets: accounts, method, salvage, model link

ALTER TABLE assets
    ADD COLUMN IF NOT EXISTS asset_model_id BIGINT REFERENCES asset_models(id),
    ADD COLUMN IF NOT EXISTS asset_group VARCHAR(100),
    ADD COLUMN IF NOT EXISTS salvage_value NUMERIC(14,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS method VARCHAR(30) NOT NULL DEFAULT 'STRAIGHT_LINE',
    ADD COLUMN IF NOT EXISTS duration_unit VARCHAR(20) NOT NULL DEFAULT 'YEARS',
    ADD COLUMN IF NOT EXISTS duration_value INT NOT NULL DEFAULT 5,
    ADD COLUMN IF NOT EXISTS computation VARCHAR(30) NOT NULL DEFAULT 'CONSTANT_PERIODS',
    ADD COLUMN IF NOT EXISTS prorata_date DATE,
    ADD COLUMN IF NOT EXISTS fixed_asset_account_id BIGINT REFERENCES accounts(id),
    ADD COLUMN IF NOT EXISTS depreciation_account_id BIGINT REFERENCES accounts(id),
    ADD COLUMN IF NOT EXISTS expense_account_id BIGINT REFERENCES accounts(id),
    ADD COLUMN IF NOT EXISTS journal_id BIGINT REFERENCES journals(id);

-- Backfill useful life / prorata / default accounts for existing rows
UPDATE assets SET
    duration_value = GREATEST(1, useful_life_months / 12),
    duration_unit = 'YEARS',
    method = 'STRAIGHT_LINE',
    prorata_date = COALESCE(prorata_date, acquisition_date),
    fixed_asset_account_id = COALESCE(fixed_asset_account_id, (SELECT id FROM accounts WHERE code = '1600' LIMIT 1)),
    depreciation_account_id = COALESCE(depreciation_account_id, (SELECT id FROM accounts WHERE code = '1601' LIMIT 1)),
    expense_account_id = COALESCE(expense_account_id, (SELECT id FROM accounts WHERE code = '6100' LIMIT 1)),
    journal_id = COALESCE(journal_id, (SELECT id FROM journals WHERE type = 'GENERAL' LIMIT 1));
