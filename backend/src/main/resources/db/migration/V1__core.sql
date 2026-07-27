-- Core: auth + master data

CREATE TABLE roles (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE users (
    id         BIGSERIAL PRIMARY KEY,
    username   VARCHAR(100) UNIQUE NOT NULL,
    password   VARCHAR(255) NOT NULL,
    full_name  VARCHAR(150),
    email      VARCHAR(150),
    enabled    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    updated_at TIMESTAMP
);

CREATE TABLE user_roles (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE uom (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    code VARCHAR(20) UNIQUE
);

CREATE TABLE taxes (
    id   BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    rate NUMERIC(6,3) NOT NULL DEFAULT 0
);

CREATE TABLE partners (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(200) NOT NULL,
    is_customer BOOLEAN NOT NULL DEFAULT FALSE,
    is_vendor   BOOLEAN NOT NULL DEFAULT FALSE,
    email       VARCHAR(150),
    phone       VARCHAR(50),
    address     VARCHAR(300),
    created_at  TIMESTAMP NOT NULL DEFAULT now(),
    updated_at  TIMESTAMP
);

CREATE TABLE products (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(200) NOT NULL,
    sku        VARCHAR(100) UNIQUE,
    sale_price NUMERIC(14,2) NOT NULL DEFAULT 0,
    cost_price NUMERIC(14,2) NOT NULL DEFAULT 0,
    uom_id     BIGINT REFERENCES uom(id),
    tax_id     BIGINT REFERENCES taxes(id),
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    updated_at TIMESTAMP
);
