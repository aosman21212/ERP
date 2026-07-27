-- Odoo-like sale order fields

ALTER TABLE sale_orders
    ADD COLUMN IF NOT EXISTS salesperson VARCHAR(255),
    ADD COLUMN IF NOT EXISTS sales_team VARCHAR(255) DEFAULT 'Sales',
    ADD COLUMN IF NOT EXISTS company_name VARCHAR(255) DEFAULT 'YourCompany',
    ADD COLUMN IF NOT EXISTS online_signature BOOLEAN DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS online_payment BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS customer_reference VARCHAR(255),
    ADD COLUMN IF NOT EXISTS tags VARCHAR(255),
    ADD COLUMN IF NOT EXISTS fiscal_position_id BIGINT REFERENCES fiscal_positions(id),
    ADD COLUMN IF NOT EXISTS analytic_account_id BIGINT REFERENCES analytic_accounts(id),
    ADD COLUMN IF NOT EXISTS source_document VARCHAR(255),
    ADD COLUMN IF NOT EXISTS opportunity VARCHAR(255),
    ADD COLUMN IF NOT EXISTS campaign VARCHAR(255),
    ADD COLUMN IF NOT EXISTS medium VARCHAR(255),
    ADD COLUMN IF NOT EXISTS source VARCHAR(255),
    ADD COLUMN IF NOT EXISTS subscription_start_date DATE,
    ADD COLUMN IF NOT EXISTS incoterm VARCHAR(64),
    ADD COLUMN IF NOT EXISTS incoterm_location VARCHAR(255),
    ADD COLUMN IF NOT EXISTS shipping_policy VARCHAR(64) DEFAULT 'ASAP',
    ADD COLUMN IF NOT EXISTS delivery_date TIMESTAMP,
    ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE sale_order_lines
    ADD COLUMN IF NOT EXISTS uom_id BIGINT REFERENCES uom(id),
    ADD COLUMN IF NOT EXISTS discount NUMERIC(8,2) NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS sale_order_optional_lines (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT NOT NULL REFERENCES sale_orders(id) ON DELETE CASCADE,
    product_id  BIGINT REFERENCES products(id),
    description VARCHAR(300),
    quantity    NUMERIC(14,3) NOT NULL DEFAULT 1,
    uom_id      BIGINT REFERENCES uom(id),
    unit_price  NUMERIC(14,2) NOT NULL DEFAULT 0,
    discount    NUMERIC(8,2) NOT NULL DEFAULT 0
);
