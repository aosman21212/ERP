-- Purchase: orders + vendor bills

CREATE TABLE purchase_orders (
    id             BIGSERIAL PRIMARY KEY,
    name           VARCHAR(50),
    partner_id     BIGINT NOT NULL REFERENCES partners(id),
    order_date     DATE NOT NULL DEFAULT CURRENT_DATE,
    state          VARCHAR(20) NOT NULL DEFAULT 'DRAFT',  -- DRAFT, CONFIRMED, DONE, CANCELLED
    amount_untaxed NUMERIC(14,2) NOT NULL DEFAULT 0,
    amount_tax     NUMERIC(14,2) NOT NULL DEFAULT 0,
    amount_total   NUMERIC(14,2) NOT NULL DEFAULT 0,
    created_at     TIMESTAMP NOT NULL DEFAULT now(),
    updated_at     TIMESTAMP
);

CREATE TABLE purchase_order_lines (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id  BIGINT REFERENCES products(id),
    description VARCHAR(300),
    quantity    NUMERIC(14,3) NOT NULL DEFAULT 1,
    unit_price  NUMERIC(14,2) NOT NULL DEFAULT 0,
    tax_id      BIGINT REFERENCES taxes(id),
    subtotal    NUMERIC(14,2) NOT NULL DEFAULT 0
);

CREATE TABLE vendor_bills (
    id                BIGSERIAL PRIMARY KEY,
    name              VARCHAR(50),
    purchase_order_id BIGINT REFERENCES purchase_orders(id),
    partner_id        BIGINT NOT NULL REFERENCES partners(id),
    bill_date         DATE NOT NULL DEFAULT CURRENT_DATE,
    state             VARCHAR(20) NOT NULL DEFAULT 'DRAFT',  -- DRAFT, POSTED, PAID
    amount_untaxed    NUMERIC(14,2) NOT NULL DEFAULT 0,
    amount_tax        NUMERIC(14,2) NOT NULL DEFAULT 0,
    amount_total      NUMERIC(14,2) NOT NULL DEFAULT 0,
    journal_entry_id  BIGINT REFERENCES journal_entries(id),
    created_at        TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE vendor_bill_lines (
    id          BIGSERIAL PRIMARY KEY,
    bill_id     BIGINT NOT NULL REFERENCES vendor_bills(id) ON DELETE CASCADE,
    product_id  BIGINT REFERENCES products(id),
    description VARCHAR(300),
    quantity    NUMERIC(14,3) NOT NULL DEFAULT 1,
    unit_price  NUMERIC(14,2) NOT NULL DEFAULT 0,
    tax_id      BIGINT REFERENCES taxes(id),
    subtotal    NUMERIC(14,2) NOT NULL DEFAULT 0
);
