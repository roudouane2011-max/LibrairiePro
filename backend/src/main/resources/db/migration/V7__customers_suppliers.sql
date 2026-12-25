-- V7__customers_suppliers.sql

CREATE TABLE customers (
    id              BIGSERIAL PRIMARY KEY,
    code            VARCHAR(30) UNIQUE,
    name            VARCHAR(200) NOT NULL,
    name_ar         VARCHAR(200),
    phone           VARCHAR(30),
    email           VARCHAR(100),
    address         VARCHAR(500),
    city            VARCHAR(100),
    nif             VARCHAR(30),
    rc              VARCHAR(30),
    notes           VARCHAR(1000),
    credit_limit    NUMERIC(12,2) NOT NULL DEFAULT 0,
    current_debt    NUMERIC(12,2) NOT NULL DEFAULT 0,
    customer_type   VARCHAR(20) NOT NULL DEFAULT 'RETAIL',
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_customers_name  ON customers(name);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_active ON customers(active);

CREATE TABLE suppliers (
    id              BIGSERIAL PRIMARY KEY,
    code            VARCHAR(30) UNIQUE,
    name            VARCHAR(200) NOT NULL,
    name_ar         VARCHAR(200),
    phone           VARCHAR(30),
    email           VARCHAR(100),
    address         VARCHAR(500),
    city            VARCHAR(100),
    nif             VARCHAR(30),
    rc              VARCHAR(30),
    notes           VARCHAR(1000),
    current_debt    NUMERIC(12,2) NOT NULL DEFAULT 0,
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_suppliers_name  ON suppliers(name);
CREATE INDEX idx_suppliers_phone ON suppliers(phone);

CREATE TABLE customer_transactions (
    id              BIGSERIAL PRIMARY KEY,
    customer_id     BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    type            VARCHAR(20) NOT NULL,
    amount          NUMERIC(12,2) NOT NULL,
    balance_after   NUMERIC(12,2) NOT NULL,
    reference       VARCHAR(100),
    notes           VARCHAR(500),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_customer_tx_customer ON customer_transactions(customer_id);

CREATE TABLE supplier_transactions (
    id              BIGSERIAL PRIMARY KEY,
    supplier_id     BIGINT NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    type            VARCHAR(20) NOT NULL,
    amount          NUMERIC(12,2) NOT NULL,
    balance_after   NUMERIC(12,2) NOT NULL,
    reference       VARCHAR(100),
    notes           VARCHAR(500),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_supplier_tx_supplier ON supplier_transactions(supplier_id);
