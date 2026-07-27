-- Accounting periods (monthly close) and audit trail

CREATE TABLE accounting_periods (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(128) NOT NULL,
    date_from       DATE NOT NULL,
    date_to         DATE NOT NULL,
    state           VARCHAR(32) NOT NULL DEFAULT 'OPEN'
);

CREATE UNIQUE INDEX ux_accounting_periods_range ON accounting_periods (date_from, date_to);

CREATE TABLE audit_events (
    id              BIGSERIAL PRIMARY KEY,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    username        VARCHAR(128),
    entity_type     VARCHAR(128) NOT NULL,
    entity_id       VARCHAR(64),
    action          VARCHAR(64) NOT NULL,
    detail          TEXT
);

CREATE INDEX ix_audit_events_created ON audit_events (created_at DESC);
